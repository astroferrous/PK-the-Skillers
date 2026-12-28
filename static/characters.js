"use strict";
// The people: ready-made outfits, custom ones, and how to draw them.

// Hats: none, full helm, wizard, hood, party, chef, horned, bandana.
const KNIGHT = { torso: "Platebody", arms: "Shoulder guards", hands: "Gloves", feet: "Boots" };
const ROBES = { torso: "Trimmed", legs: "Robe" };
const OUTFITS = [
  { name: "Rune knight", hat: "helm", main: "#4f7fb8", dark: "#2f5583", trim: "#d9b64c", parts: KNIGHT },
  { name: "Wizard", hat: "wizard", main: "#3d4fc4", dark: "#26327f", trim: "#e8d36b", parts: { ...ROBES, jaw: "Long beard", hair: "#e8e4d8" } },
  { name: "Ranger", hat: "hood", main: "#4f8f3c", dark: "#2f5c24", trim: "#8a5a2c", parts: { torso: "Belted", hands: "Bracers", feet: "Boots" } },
  { name: "Monk", hat: "hood", main: "#a5713a", dark: "#6f4a22", trim: "#e9dcc0", parts: ROBES },
  { name: "Barbarian", hat: "horned", main: "#c0392b", dark: "#7d2219", trim: "#e9e1cf", parts: { torso: "Belted", arms: "Bare", jaw: "Long beard", hair: "#c9502a", feet: "Boots" } },
  { name: "Chef", hat: "chef", main: "#f2efe6", dark: "#bdb7a6", trim: "#c0392b", parts: { torso: "Buttoned", jaw: "Moustache" } },
  { name: "Black knight", hat: "helm", main: "#3b3b44", dark: "#212127", trim: "#8b8b98", parts: KNIGHT },
  { name: "Party-goer", hat: "party", main: "#8e44ad", dark: "#5b2a71", trim: "#f0c530" },
  { name: "Pirate", hat: "bandana", main: "#e67e22", dark: "#9c5211", trim: "#2c3e50", parts: { torso: "Striped", jaw: "Stubble", feet: "Boots" } },
  { name: "Citizen", hat: "none", main: "#27a69a", dark: "#17695f", trim: "#f5d9a8" },
  { name: "Gilded knight", hat: "helm", main: "#e0b83a", dark: "#97761a", trim: "#fff3c4", parts: KNIGHT },
  { name: "Blood mage", hat: "wizard", main: "#7b1e3a", dark: "#4a1022", trim: "#d98ba0", parts: ROBES },
  { name: "Frost barbarian", hat: "horned", main: "#8fd3ea", dark: "#4f93ab", trim: "#ffffff", parts: { torso: "Belted", jaw: "Short beard", hair: "#d9b45a", feet: "Boots" } },
  { name: "Noble", hat: "none", main: "#e77fb0", dark: "#a34674", trim: "#ffe3f0", parts: { hairStyle: "Long", legs: "Skirt" } },
  { name: "Goblin friend", hat: "bandana", main: "#a8cf3a", dark: "#6b8820", trim: "#7a3f1c", parts: { torso: "Open vest", arms: "Short sleeves" } },
];

// The bots, after characters from Old School RuneScape. In the order of NAMES
// in bots.py, and numbered on from OUTFITS. Only bots can wear these.
const BOTS = [
  { bot: "Hans", hair: "#4f3a1c", hairStyle: "Curtains", torso: "Jacket", main: "#a8391c", shirt: "#9a8f8c", cuff: "#7a1f1a", leg: "#6b6769", feet: "Boots", shoe: "#5b3a20" },
  { bot: "Aubury", hair: "#c9c4c6", jaw: "Long beard", monocle: true, collar: { main: "#e8b21f", light: "#f4efe2" }, torso: "Jacket", main: "#7d705c", shirt: "#eeeae0", arms: "Short sleeves", hands: "Bracers", bracer: "#4a463e", leg: "#a0937f", shoe: "#5b3a20", cape: { color: "#c2c0ba", trim: "#e4e2dc" } },
  { bot: "Zaff", skin: "#a37f47", hair: "#4a3714", jaw: "Long beard", main: "#8d7a2e", trim: "#77726a", leg: "#80661f", legs: "Robe", shoe: "#4a2f1a" },
  { bot: "Oziach", hair: "#5a4212", jaw: "Moustache", main: "#3f7f92", torso: "Plain", arms: "Shoulder guards", guard: "#5d8298", hands: "Bracers", bracer: "#8d9bb0", leg: "#5f4a5e", feet: "Boots", shoe: "#5b3420", cape: { color: "#4a7f96", trim: "#39667a" } },
  { bot: "Duradel", skin: "#d08a48", hair: "#4a3520", hairStyle: "Tuft", paint: "#b3201a", collar: { main: "#a81f1c", light: "#2a2426" }, torso: "Jacket", main: "#2b2527", shirt: "#7a5216", belt: "#8f1f1a", arms: "Bare", hands: "Bracers", bracer: "#7f929b", leg: "#6a4712", feet: "Boots", shoe: "#5b3420", cape: { color: "#221c1f", trim: "#3a3235" } },
  { bot: "Nieve", hair: "#e6c619", hairStyle: "Long", torso: "Midriff", main: "#77757a", trim: "#d8d0a4", arms: "Shoulder guards", sleeve: 0, guard: "#77766f", spikes: true, hands: "Long gloves", glove: "#5f5d62", legs: "Loincloth", leg: "#77757a", feet: "Boots", shoe: "#5f5d62", cape: { color: "#a3201c", trim: "#7d1714" } },
  { bot: "WOM", hat: "party", hair: "#f4f2ec", hairStyle: "Bald", jaw: "Long beard", glasses: true, torso: "Plain", main: "#6f6420", belt: "#7a1a1a", leg: "#6a601e", legs: "Robe", shoe: "#5b3420", cape: { color: "#2030d8", trim: "#1a27ae" } },
  { bot: "Romeo", hair: "#4f3a1c", hairStyle: "Curtains", ruff: "#eef0f2", torso: "Doublet", main: "#a84a48", cuff: "#dfe4ea", leg: "#6b2450", feet: "Boots", shoe: "#2f2436", cape: { color: "#2f6a5c", trim: "#245246" } },
  { bot: "Konar", skin: "#3f5468", eyes: "#3ff0ee", hair: "#a01f66", hairStyle: "Long", collar: { main: "#a07a42", light: "#7d5c30" }, torso: "Jacket", main: "#2c4156", shirt: "#6a4c14", belt: "#a07a42", hands: "Gloves", glove: "#a07a42", leg: "#5f4412", feet: "Boots", shoe: "#a9824a" },
];

// The parts of a custom outfit, in the order they are sent. The number of
// options for each has to match LOOK_SIZES in game.py.
const LOOK = [
  { key: "hat", label: "Hat", options: ["None", "Full helm", "Wizard hat", "Hood", "Party hat", "Chef's hat", "Horned helm", "Bandana"] },
  { key: "hair", label: "Hair", options: ["Short", "Bald", "Spiky", "Long", "Mohawk", "Ponytail", "Topknot", "Big", "Curtains"] },
  { key: "jaw", label: "Jaw", options: ["Clean-shaven", "Stubble", "Moustache", "Goatee", "Short beard", "Long beard"] },
  { key: "torso", label: "Torso", options: ["Plain", "Belted", "Striped", "Buttoned", "Open vest", "Platebody", "Tabard"] },
  { key: "arms", label: "Arms", options: ["Long sleeves", "Short sleeves", "Bare", "Striped", "Shoulder guards"] },
  { key: "hands", label: "Hands", options: ["Bare", "Gloves", "Bracers", "Long gloves"] },
  { key: "legs", label: "Legs", options: ["Trousers", "Shorts", "Striped", "Patched", "Skirt", "Robe"] },
  { key: "feet", label: "Feet", options: ["Shoes", "Boots", "Bare"] },
  { key: "hatColor", label: "Hat", options: ["#4f7fb8", "#c0392b", "#4f8f3c", "#e0b83a", "#8e44ad", "#f2efe6", "#3b3b44", "#e67e22", "#27a69a", "#e77fb0", "#8fd3ea", "#8b8b98"] },
  { key: "hairColor", label: "Hair", options: ["#5b3a1e", "#241a14", "#8a5a2c", "#d9b45a", "#c9502a", "#e8e4d8", "#8b8b98", "#4f8f3c", "#4f7fb8", "#e77fb0"] },
  { key: "torsoColor", label: "Torso", options: ["#4f7fb8", "#c0392b", "#4f8f3c", "#e0b83a", "#8e44ad", "#f2efe6", "#3b3b44", "#e67e22", "#27a69a", "#e77fb0", "#a5713a", "#8b8b98"] },
  { key: "legsColor", label: "Legs", options: ["#6f4a22", "#3b3b44", "#2f5583", "#2f5c24", "#7d2219", "#bdb7a6", "#5b2a71", "#97761a", "#17695f", "#a34674", "#8b8b98", "#c98a4a"] },
  { key: "feetColor", label: "Feet", options: ["#3a2a1a", "#1f1b1a", "#8a5a2c", "#7d2219", "#2f5c24", "#2f5583", "#8b8b98", "#d9d4c5"] },
  { key: "skin", label: "Skin", options: ["#e8b88a", "#f4d3b0", "#d39c6a", "#b57a4a", "#8a5632", "#5e3a22", "#7fa84a", "#9fb4c8"] },
  { key: "iris", label: "Eyes", options: ["#2a1c12", "#7a4a1e", "#3f7fd0", "#6fc3ea", "#3f9a4a", "#8a8f3a", "#8b8b98", "#e0a020", "#c0392b", "#8e44ad"] },
];
// The capes by number, as in emotes.js
const CAPE_NAMES = ["None", "Attack", "Strength", "Defence", "Ranged", "Prayer", "Magic", "Runecraft", "Hitpoints", "Crafting", "Mining", "Smithing", "Fishing", "Cooking", "Firemaking", "Woodcutting", "Agility", "Herblore", "Thieving", "Fletching", "Slayer", "Farming", "Construction", "Hunter", "Sailing", "Max Cape", "Fire Cape", "Achievement Cape", "Quest Cape", "Imbued Saradomin cape", "Imbued Guthix cape", "Imbued Zamorak cape", "Pete Kayer cape", "Ava's assembler", "Void cape", "Infernal cape", "Dizana's quiver"];
const HATS = ["none", "helm", "wizard", "hood", "party", "chef", "horned", "bandana"];

const CRYSTAL_COLOR = "#b9c7d9"; // As in game.py
// Of its plates, the cloth between them and the trousers. As it comes, pale plates go with teal cloth. In any other
// colour, as the elves dye it, the cloth is a darker shade of the plates, or a paler one if they are nearly black.
function crystalColors(plate = CRYSTAL_COLOR) {
  if (plate === CRYSTAL_COLOR) return { plate, cloth: "#456f6d", under: "#666d6a" };
  if (brightness(plate) >= 60) return { plate, cloth: shade(plate, 0.58), under: shade(plate, 0.36) };
  const paler = (add) => "#" + [1, 3, 5].map((i) => (parseInt(plate.slice(i, i + 2), 16) + add).toString(16).padStart(2, "0")).join("");
  return { plate: paler(14), cloth: paler(52), under: paler(30) };
}

// Everything drawBody needs to know, for either kind of outfit
function styleOf(outfit) {
  if (outfit.base !== undefined) {
    const { base, weapon, shield, headgear, robes, boots, gloves, neck, cape, packColor, crystalColor } = outfit; // See dress in gear.js.
    const style = styleOf(base);
    if (headgear) {
      const { hat, main, trim, full, beast, glow, dyed } = GEAR[headgear];
      Object.assign(style, { hat, hatMain: main, hatTrim: trim, beast, glow });
      if (dyed) Object.assign(style, { hatMain: crystalColors(crystalColor).plate, hatTrim: crystalColors(crystalColor).cloth });
      if (full) Object.assign(style, { hairStyle: "Bald", jaw: "Clean-shaven", glasses: false, monocle: false });
      if (["Spiky", "Mohawk", "Topknot", "Big", "Tuft"].includes(style.hairStyle)) style.hairStyle = "Short";
    }
    if (robes) Object.assign(style, { sleeve: undefined, cuff: undefined, belt: undefined, collar: undefined, ruff: undefined, armMain: GEAR[robes].robes.arms ? undefined : style.main }, GEAR[robes].robes);
    if (robes && GEAR[robes].dyed) {
      const { plate, cloth, under } = crystalColors(crystalColor);
      Object.assign(style, { main: cloth, armMain: cloth, trim: plate, cuff: plate, leg: under });
    }
    if (boots) Object.assign(style, { glove: style.glove ?? style.shoe, feet: "Boots", shoe: GEAR[boots].boots.main, boots: GEAR[boots].boots });
    if (gloves) Object.assign(style, { hands: "Gloves", glove: GEAR[gloves].gloves.main, gloves: GEAR[gloves].gloves });
    if (neck) style.amulet = GEAR[neck].amulet;
    return { ...style, weapon, shield, cape: CAPE_NAMES[cape] ?? style.cape, packColor };
  }
  if (outfit >= OUTFITS.length) {
    return {
      hat: "none", hatMain: "#1f2fe0", hatTrim: "#1f2fe0", hairStyle: "Short", jaw: "Clean-shaven", skin: "#d9a374", torso: "Trimmed", trim: "#f0e2b8",
      arms: "Long sleeves", hands: "Bare", legs: "Trousers", feet: "Shoes", ...BOTS[outfit - OUTFITS.length],
    };
  }
  if (typeof outfit === "number") {
    const { hat, main, dark, trim, parts } = OUTFITS[outfit];
    return {
      hat, hatMain: main, hatTrim: trim,
      hairStyle: "Short", hair: "#5b3a1e", jaw: "Clean-shaven", skin: "#e8b88a",
      torso: "Trimmed", arms: "Long sleeves", hands: "Bare", legs: "Trousers", feet: "Shoes",
      main, trim, leg: dark, shoe: "#4a3422",
      ...parts,
    };
  }
  const the = Object.fromEntries(LOOK.map(({ key, options }, i) => [key, options[outfit[i]] ?? outfit[i]])); // Colours can be their own
  const hat = HATS[outfit[0]];
  // Under a hat, tall hair lies flat. Hoods and full helms hide it all.
  const flat = ["helm", "hood"].includes(hat) || (hat !== "none" && ["Spiky", "Mohawk", "Topknot", "Big"].includes(the.hair));
  return {
    ...the, hat,
    hatMain: the.hatColor,
    hatTrim: hat === "party" || hat === "bandana" ? the.hatColor : "#e9dfc4",
    hairStyle: flat ? "Short" : the.hair,
    hair: the.hairColor,
    main: the.torsoColor,
    trim: brightness(the.torsoColor) > 200 ? "#c0392b" : "#f0e2b8", // Something that shows up on it
    leg: the.legsColor,
    shoe: the.feetColor,
  };
}

const DARK_EYES = LOOK.find(({ key }) => key === "iris").options[0]; // What everyone has unless they choose
// A slayer helmet: goggles, a nose peg, ear muffs and spikes. beast: the boss that
// one of the others is made to look like.
function drawSlayerHelm({ box, round, poly, line }, { hatMain: main, hatTrim: trim, glow, beast }, dir) {
  const [dark, light] = [shade(main, 0.6), shade(main, 1.45)];
  const bone = "#e9e1cf";
  const both = (color, ...points) => {
    for (const way of [-1, 1]) poly(color, ...points.map(([x, y]) => [16 + way * x, y]));
  };
  if (dir === "right") {
    if (beast === "kbd") {
      poly(shade(bone, 0.65), [15, 3], [9, -3], [1, -6], [6, 0], [9, 6]);
      poly(bone, [14, 2], [9, -3], [1, -6], [7, -1], [10, 4]);
    } else if (beast === "jad") {
      for (const [x, y] of [[17, -7], [11, -7], [5, -4], [2, 2], [1, 8]]) poly(trim, [x, y], [x + 7, y + 9], [x + 1, y + 11]), line("#ffd23f", x + 1, y + 2, x + 3, y + 6);
    } else if (beast === "zulrah") {
      poly(trim, [14, -1], [6, -4], [1, 3], [1, 14], [5, 22], [11, 20]);
      for (const y of [1, 7, 13]) line(dark, 10, y + 3, 3, y + 1);
      line(light, 5, -2, 2, 5);
    } else if (beast === "hunllef") {
      for (const [x, y] of [[17, -8], [10, -9], [4, -4]]) poly(trim, [x, y], [x + 7, 5], [x + 1, 7]), line("#ffffff", x + 1, y + 2, x + 4, 3);
    } else for (const [x, y] of [[17, -4], [12, -5], [7, -2]]) poly(trim, [x, y], [x + 5, 4], [x + 1, 5]);
    round(dark, 7, 1, 18, 19, 5);
    round(main, 7, 1, 17, 17, 5);
    line(light, 12, 3, 19, 3);
    poly(OUTLINE, [16, 8], [25, 9], [25, 13], [16, 13]);
    box(glow, 20, 10, 4, 2);
    poly(dark, [15, 14], [26, 14], [26, 18], [22, 21], [15, 20]);
    for (const x of [18, 21, 24]) box(OUTLINE, x, 16, 1, 3);
    if (beast === "kbd") poly(bone, [21, 14], [24, 14], [23, 18]), poly(main, [22, 7], [28, 11], [27, 14], [24, 13]);
    else if (beast === "jad") poly(bone, [18, 18], [23, 20], [29, 16], [29, 9], [26, 14], [21, 16]), line("#ff8a2b", 10, 5, 13, 9), line("#ff8a2b", 13, 9, 11, 14);
    else if (beast === "zulrah") for (const x of [20, 24]) poly(bone, [x, 14], [x + 2, 14], [x + 1, 19]);
    else if (beast === "hunllef") poly(trim, [23, 14], [29, 12], [26, 18]);
    else poly(light, [24, 9], [27, 13], [24, 14]);
    if (!beast) round(trim, 9, 8, 6, 7, 2), round(dark, 10, 9, 4, 5, 2);
    return;
  }
  const back = dir === "up";
  // What goes behind it
  if (beast === "kbd") {
    both(shade(bone, 0.65), [4, 4], [8, -3], [13, -9], [12, -2], [9, 6]);
    both(bone, [5, 3], [9, -3], [13, -9], [11, -2], [8, 4]);
    both(dark, [8, 6], [14, 3], [12, 8], [15, 12], [8, 15]);
  } else if (beast === "jad") {
    both(trim, [2, 3], [3, -9], [7, 2]), both(trim, [5, 4], [9, -6], [10, 5]), both(trim, [7, 7], [14, 0], [10, 11]), both(trim, [7, 12], [15, 8], [9, 17]);
    both("#ffd23f", [4, 0], [3.5, -5], [6, 1]), both("#ffd23f", [8, 1], [9, -3], [9.5, 3]);
  } else if (beast === "zulrah") {
    both(trim, [3, 0], [9, -4], [14, 2], [14, 13], [10, 21], [5, 20]);
    for (const way of [-1, 1]) for (const y of [2, 8, 14]) line(dark, 16 + way * 8, y + 1, 16 + way * 13, y);
  } else if (beast === "hunllef") {
    both(trim, [5, 4], [8, -5], [10, 5]), both(trim, [7, 8], [14, 1], [10, 13]);
    poly(trim, [12, 4], [16, -10], [20, 4]);
    line("#ffffff", 16, -7, 15, 1);
  } else {
    poly(trim, [13, 3], [16, -5], [19, 3]);
    both(trim, [4, 4], [7, -3], [9, 5]);
  }
  round(dark, 6, 1, 20, 19, 5);
  round(main, 7, 1, 18, 17, 5);
  line(light, 11, 3, 16, 3);
  if (!beast) for (const x of [4, 24]) round(trim, x, 8, 4, 7, 2);
  if (back) {
    line(dark, 16, 2, 16, 17);
    for (const y of [7, 12]) line(dark, 9, y, 23, y);
    if (beast === "jad") line("#ff8a2b", 12, 5, 14, 10), line("#ff8a2b", 19, 9, 21, 14);
    if (beast === "zulrah") poly(trim, [13, 2], [19, 2], [16, 15]);
    if (beast === "hunllef") poly(trim, [13, 3], [19, 3], [16, 14]), line("#ffffff", 15, 4, 16, 9);
    return;
  }
  both(OUTLINE, [1, 10], [8, 7], [9, 9], [8, 13], [1, 13]);
  for (const x of [10, 18]) box(glow, x, 10, 4, 2);
  box(light, 15, 9, 2, 5);
  poly(dark, [9, 14], [23, 14], [21, 19], [16, 22], [11, 19]);
  for (const x of [12, 14, 17, 19]) box(OUTLINE, x, 16, 1, 3);
  if (beast === "kbd") both(bone, [3, 14], [6, 14], [4, 19]), poly(light, [14, 3], [18, 3], [16, 8]);
  else if (beast === "jad") both(bone, [2, 20], [7, 20], [12, 16], [12, 9], [9, 14], [5, 17]), line("#ff8a2b", 12, 4, 14, 7), line("#ff8a2b", 20, 3, 18, 7);
  else if (beast === "zulrah") both(bone, [2, 14], [5, 14], [3.5, 19]), poly(trim, [14, 1], [18, 1], [16, 8]);
  else if (beast === "hunllef") both(trim, [6, 14], [11, 12], [8, 19]), poly("#ffffff", [15, 3], [17, 3], [16, 8]);
}
// The helms of the six brothers, seen from the front, behind or the right
const BARROWS_HELMS = {
  // A deep hood that lies over the shoulders
  ahrim({ poly, line }, { main, dark, light, side, back }) {
    if (side) {
      poly(main, [7, 4], [11, -2], [18, -3], [23, 1], [25, 7], [20, 8], [17, 11], [16, 21], [10, 23], [3, 20], [6, 11]);
      poly(dark, [7, 4], [10, 0], [11, 9], [10, 23], [3, 20], [6, 11]);
      line(light, 13, -1, 18, -1), line(dark, 24, 7, 20, 8, 1.5), line(dark, 20, 8, 17, 11, 1.5), line(dark, 17, 11, 16, 20, 1.5);
      return;
    }
    const [one, other] = [[[9, 23], [3, 20], [6, 11], [8, 3], [12, -3], [20, -3], [24, 3], [26, 11], [29, 20], [23, 23]], [[22, 9], [19, 6], [13, 6], [10, 9]]];
    poly(main, ...one, ...(back ? [[16, 24]] : other));
    poly(dark, [20, -3], [24, 3], [26, 11], [29, 20], [23, 23], [23, 8]);
    line(light, 12, -1, 10, 4);
    if (back) return line(dark, 16, 0, 16, 22);
    line(dark, 10, 21, 10, 9, 1.5), line(dark, 10, 9, 13, 6, 1.5), line(dark, 13, 6, 19, 6, 1.5), line(dark, 19, 6, 22, 9, 1.5), line(dark, 21.5, 9, 21.5, 21, 1.5);
  },
  // Open in the shape of a T, with a spike on top
  dharok({ box, poly, line }, { main, trim, dark, light, side, back }) {
    poly(trim, side ? [13, -2] : [14, -3], [16, -12], side ? [17, -3] : [18, -3]);
    if (side) {
      poly(main, [7, 9], [8, 2], [12, -2], [17, -3], [22, 0], [25, 5], [25, 9], [18, 9], [18, 13], [21, 15], [21, 21], [9, 20], [7, 15]);
      poly(dark, [7, 9], [8, 2], [11, 0], [11, 20], [9, 20], [7, 15]);
      box(main, 23, 8, 2, 5), line(dark, 11, 8, 24, 8), line(light, 13, 0, 18, -1);
      return;
    }
    poly(main, [6, 9], [7, 2], [11, -2], [16, -4], [21, -2], [25, 2], [26, 9]);
    if (back) box(main, 7, 8, 18, 11), poly(dark, [21, -2], [25, 2], [26, 9], [25, 19], [21, 19]), line(dark, 16, -2, 16, 18);
    else {
      for (const way of [-1, 1]) poly(way < 0 ? main : dark, ...[[10, 8], [6, 8], [6, 13], [3, 14], [3, 21], [9, 19]].map(([x, y]) => [16 + way * x, y]));
      poly(dark, [21, -2], [25, 2], [26, 9], [22, 9]);
      box(main, 15, 8, 3, 5), box(dark, 17, 8, 1, 5), box(dark, 7, 8, 18, 1);
    }
    line(light, 11, 0, 9, 5), line(light, 12, -1, 15, -2);
  },
  // Closed but for a slit, with two long horns
  guthan({ box, poly, line }, { main, trim, dark, light, side, back }) {
    if (side) {
      poly(main, [7, 8], [8, 1], [12, -2], [19, -2], [23, 1], [25, 8]);
      poly(main, [7, 7], [17, 7], [17, 13], [25, 13], [25, 18], [21, 21], [10, 21], [7, 17]);
      poly(dark, [7, 8], [8, 1], [10, 0], [11, 21], [10, 21], [7, 17]);
      line(dark, 17, 8, 25, 8), line(light, 13, 0, 18, 0), line(light, 17, 14, 23, 14);
      poly(trim, [12, 6], [12, 0], [15, -5], [20, -10], [19, -4], [18, 1], [17, 6]), line(shade(trim, 0.7), 17, 5, 19, -7);
      return;
    }
    for (const way of [-1, 1]) {
      const at = (...points) => points.map(([x, y]) => [16 + way * x, y]);
      poly(trim, ...at([7, 0], [8, 6], [13, 4], [17, -1], [20, -9], [14, -3], [11, 0]));
      poly(shade(trim, 0.7), ...at([8, 4], [8, 6], [13, 4], [17, -1], [19, -6], [14, 1], [12, 3]));
    }
    poly(main, [7, 8], [8, 1], [12, -2], [20, -2], [24, 1], [25, 8]);
    poly(dark, [20, -2], [24, 1], [25, 8], [22, 8]);
    if (back) box(main, 7, 8, 18, 12), box(dark, 22, 8, 3, 12), line(dark, 16, 0, 16, 19);
    else {
      box(main, 7, 8, 3, 6), box(dark, 22, 8, 3, 6), box(dark, 8, 8, 16, 1);
      poly(main, [7, 13], [25, 13], [25, 18], [20, 22], [12, 22], [7, 18]), poly(dark, [21, 13], [25, 13], [25, 18], [20, 22]);
      line(light, 9, 14, 20, 14), line(dark, 16, 15, 16, 21);
    }
    line(light, 10, 2, 13, -1);
  },
  // A cap with long flaps, and a cloth over the mouth
  karil({ box, poly, line }, { main, trim, dark, light, side, back }) {
    if (side) {
      poly(trim, [14, 13], [25, 12], [24, 17], [19, 20], [14, 18]);
      poly(dark, [8, 6], [15, 6], [14, 24], [7, 22]);
      poly(main, [7, 7], [8, 1], [12, -3], [19, -3], [23, 1], [25, 7]);
      line(light, 12, -1, 18, -2), line(dark, 8, 7, 24, 7);
      return;
    }
    if (back) poly(dark, [7, 6], [25, 6], [26, 23], [16, 20], [6, 23]), line(main, 16, 8, 16, 19);
    else {
      poly(trim, [9, 13], [16, 12], [23, 13], [22, 18], [16, 21], [10, 18]), line(shade(trim, 0.7), 12, 17, 20, 17);
      for (const way of [-1, 1]) poly(dark, ...[[10, 6], [6.5, 6], [6.5, 19], [9, 24], [11, 22]].map(([x, y]) => [16 + way * x, y]));
    }
    poly(main, [6, 7], [7, 1], [12, -3], [20, -3], [25, 1], [26, 7]);
    poly(dark, [20, -3], [25, 1], [26, 7], [22, 7]);
    line(light, 10, 2, 13, -1), line(dark, 7, 7, 25, 7);
  },
  // Closed, with a dark T to see through and two tusks
  torag({ box, poly, line }, { main, trim, dark, light, side, back }) {
    const deep = "#1f1c10";
    if (side) {
      poly(main, [7, 7], [8, 1], [12, -3], [19, -3], [24, 1], [25, 6], [25, 18], [21, 22], [10, 21], [7, 17]);
      poly(dark, [7, 7], [8, 1], [10, 0], [11, 21], [10, 21], [7, 17]);
      poly(deep, [16, 8], [25, 9], [25, 12], [19, 11]), box(deep, 23, 11, 2, 8), line(light, 13, -1, 18, -1);
      poly(trim, [15, 20], [15, 15], [21, 15], [26, 9], [27, 14], [24, 20]), line(shade(trim, 0.7), 16, 19, 24, 18);
      return;
    }
    poly(main, [7, 5], [11, -2], [16, -4], [21, -2], [25, 5], [25, 18], [21, 22], [11, 22], [7, 18]);
    poly(dark, [21, -2], [25, 5], [25, 18], [21, 22], [21, 6]);
    line(light, 10, 3, 13, -1);
    if (back) return line(dark, 16, -2, 16, 21);
    poly(deep, [8, 7], [15, 10], [18, 10], [24, 7], [23, 11], [18, 13], [18, 21], [15, 21], [15, 13], [9, 11]);
    for (const way of [-1, 1]) {
      const at = (...points) => points.map(([x, y]) => [16.5 + way * x, y]);
      poly(trim, ...at([3, 20], [3, 15], [8, 15], [12, 8], [13, 14], [10, 20]));
      poly(shade(trim, 0.7), ...at([3, 20], [3, 18.5], [9, 18], [12.5, 12], [13, 14], [10, 20]));
    }
  },
  // A barred visor, two thin spikes and a dark crest behind
  verac({ box, round, poly, line }, { main, trim, dark, light, side, back }) {
    const [deep, crest] = ["#141f16", "#25230c"];
    const spike = "#6a6a5e";
    if (side) {
      poly(crest, [13, 0], [12, -9], [7, -14], [2, -11], [1, -3], [4, 5], [9, 5]), line(shade(crest, 1.8), 6, -10, 5, 0);
      poly(main, [7, 7], [9, 0], [13, -3], [19, -3], [24, 2], [26, 8], [25, 18], [20, 22], [10, 21], [7, 17]);
      poly(dark, [7, 7], [9, 0], [11, -1], [11, 21], [10, 21], [7, 17]);
      poly(spike, [16, -1], [20, -1], [21, -11]);
      poly(trim, [15, 7], [25, 6], [27, 11], [26, 17], [15, 18], [13, 12]);
      for (const x of [16, 19, 22]) box(deep, x, 8, 2, 8);
      box(deep, 25, 9, 1, 6), line(light, 14, -1, 18, -2);
      return;
    }
    poly(crest, [11, 0], [11, -8], [14, -14], [19, -14], [22, -8], [21, 0]), line(shade(crest, 1.8), 14, -10, 14, -3);
    for (const way of [-1, 1]) poly(way < 0 ? shade(spike, 1.2) : spike, ...[[7, 2], [3, -1], [8, -11]].map(([x, y]) => [16 + way * x, y]));
    poly(main, [7, 7], [8, 1], [12, -3], [20, -3], [24, 1], [25, 7], [25, 18], [21, 22], [11, 22], [7, 18]);
    poly(dark, [20, -3], [24, 1], [25, 7], [25, 18], [21, 22], [22, 7]);
    line(light, 10, 2, 13, -1);
    if (back) return poly(crest, [13, -3], [19, -3], [18, 12], [14, 12]);
    round(trim, 8, 6, 16, 13, 3), box(shade(trim, 1.2), 10, 6, 11, 1);
    for (const x of [10, 13, 17, 20]) box(deep, x, 8, 2, 9);
  },
};
// Two tall ears, a point on the brow, and a mask with a strip of cloth down the middle
function drawCrystalHelm({ box, poly, line }, { main, trim, dark, light, side, back }) {
  if (side) {
    poly(dark, [12, 0], [13, -6], [17, 0]);
    poly(main, [6, 4], [6, -2], [7, -7], [11, -3], [17, -3], [22, 0], [26, 6], [24, 9], [17, 9], [17, 13], [25, 14], [25, 18], [21, 22], [13, 20], [9, 17], [7, 12]);
    poly(dark, [6, 4], [6, -2], [7, -6], [9, 2], [11, 18.5], [9, 17], [7, 12]);
    line(light, 13, -1, 19, 1), line(light, 18, 14, 22, 15), line(dark, 13, 9, 24, 9), line(light, 8, -4, 10, -1);
    box(trim, 23, 13, 2, 7);
    return;
  }
  for (const way of [-1, 1]) {
    const at = (...points) => points.map(([x, y]) => [16 + way * x, y]);
    poly(way < 0 ? main : dark, ...at([9, 3], [9.5, -2], [8.5, -7], [6.5, -3], [3, -2]));
    poly(way < 0 ? light : main, ...at([7, 0], [8, -2], [8.3, -5.5], [6.8, -2]));
  }
  poly(main, [7, 8], [7, 3], [9, -1], [13, -3], [19, -3], [23, -1], [25, 3], [25, 8]);
  poly(dark, [21, -2], [23, -1], [25, 3], [25, 8], [22, 8]);
  if (back) {
    poly(main, [7, 7], [25, 7], [24, 17], [16, 21], [8, 17]), poly(dark, [22, 7], [25, 7], [24, 17], [20, 19]);
    line(dark, 16, -2, 16, 19), line(light, 10, 2, 13, -1);
    return;
  }
  poly(main, [6.5, 6], [16, 7], [16, 10], [10, 8.5], [9.5, 13], [15, 14], [15, 22], [9, 19], [7, 14]);
  poly(dark, [25.5, 6], [16, 7], [16, 10], [22, 8.5], [22.5, 13], [17, 14], [17, 22], [23, 19], [25, 14]);
  poly(shade(main, 0.88), [18, 14], [23, 13], [23, 17], [18, 21]);
  poly(trim, [14.5, 13], [18, 13], [18, 21], [16, 23], [14.5, 21]);
  poly(light, [13, 5], [16, -2], [19, 5], [16, 9.5]), poly(main, [16, -2], [19, 5], [16, 9.5]);
  line(light, 9, 3, 12, -1), line(light, 9, 14, 13, 15);
}
function drawHat(tools, style, dir) {
  if (style.hat === "slayer") drawSlayerHelm(tools, style, dir);
  else drawOtherHat(tools, style, dir);
}
function drawOtherHat({ box, oval, round, poly, line }, { hat, hatMain: main, hatTrim: trim, iris = DARK_EYES, crest = "plume" }, dir) {
  const side = dir === "right";
  const back = dir === "up";
  const [dark, light] = [shade(main, 0.66), shade(main, 1.25)];
  if (hat === "helm") {
    // The plume goes behind the helmet. Only the brothers in barrows.js have other crests.
    if (crest === "cone") {
      poly(dark, [8, 6], [14, -10], [17, -10], [24, 6]);
      poly(main, [8, 6], [14, -10], [16, -10], [20, 6]);
      line(light, 11, 3, 14, -7);
    } else if (crest === "ridge") {
      if (side) poly(trim, [5, 8], [6, 0], [13, -3], [21, 0], [21, 4], [9, 5]);
      else poly(trim, [14, 4], [15, -3], [17, -3], [18, 4]);
    } else if (crest === "none") {
      // Bare metal
    } else if (side) {
      poly(trim, [19, 3], [18, -3], [13, -6], [7, -5], [3, 0], [3, 10], [6, 12], [8, 5], [12, 3]);
      line(shade(trim, 0.7), 14, -3, 7, -1);
      line(shade(trim, 0.7), 6, 0, 5, 9);
    } else {
      poly(trim, [13, 4], [13, -4], [15, -6], [17, -6], [19, -4], [19, 4]);
      box(shade(trim, 0.7), 17, -4, 1, 7);
    }
    round(main, 7, 2, 18, 17, 3);
    box(light, 9, 5, 2, 9);
    box(light, 11, 3, 6, 1);
    box(dark, 22, 5, 2, 12);
    box(dark, 9, 18, 14, 1);
    if (back) {
      if (crest !== "plume") line(dark, 16, 3, 16, 17);
      else {
        round(trim, 13, 1, 6, 13, 1);
        box(shade(trim, 0.7), 16, 3, 1, 10);
      }
    } else {
      const x = side ? 15 : 9;
      box(light, x, 8, side ? 10 : 14, 1);
      box(OUTLINE, x, 9, side ? 10 : 14, 4);
      for (const eye of side ? [20] : [12, 18]) box(iris === DARK_EYES ? "#f4f0e4" : iris, eye, 10, 2, 2);
      box(OUTLINE, side ? 23 : 15, 12, side ? 1 : 2, 6);
      for (const y of [14, 16]) for (const slit of side ? [18] : [11, 19]) box(dark, slit, y, 2, 1);
    }
  } else if (hat === "wizard") {
    // Tall, with the tip flopping backwards
    poly(main, [8, 7], [11, 0], [13, -5], [10, -7], [16, -8], [20, -4], [22, 1], [24, 7]);
    poly(dark, [20, 7], [18, -1], [17, -7], [20, -4], [22, 1], [24, 7]);
    line(light, 11, 4, 14, -3);
    box(trim, 9, 4, 14, 2);
    box(shade(trim, 0.7), 19, 4, 4, 2);
    oval(dark, 3, 5, 26, 5);
    oval(main, 3, 4, 26, 5);
    box(light, 7, 5, 10, 1);
    box(trim, 9, 3, 14, 2);
    box(shade(trim, 0.7), 19, 3, 4, 2);
    if (!back) {
      box(trim, 14, -2, 1, 3);
      box(trim, 13, -1, 3, 1);
    }
  } else if (hat === "hood") {
    // A cowl over the shoulders, then the hood itself
    round(dark, side ? 9 : 7, side ? 18 : 17, side ? 11 : 18, 5, 2);
    round(main, side ? 9 : 7, side ? 17 : 16, side ? 11 : 18, 5, 2);
    if (back) {
      round(main, 7, 2, 18, 17, 4);
      box(dark, 15, 5, 2, 13);
      box(dark, 22, 6, 2, 11);
    } else if (side) {
      poly(main, [6, 9], [8, 4], [13, 1], [20, 1], [24, 5], [23, 7], [18, 7], [16, 10], [16, 18], [9, 19], [7, 15]);
      line(dark, 17, 8, 16, 10);
      box(dark, 16, 10, 1, 7);
      line(dark, 18, 7, 23, 7);
    } else {
      round(main, 7, 1, 18, 7, 4);
      box(main, 7, 5, 3, 13);
      box(main, 22, 5, 3, 13);
      box(dark, 10, 7, 12, 1);
      box(dark, 10, 7, 1, 10);
      box(dark, 21, 7, 1, 10);
      box(dark, 24, 7, 1, 10);
    }
    box(light, 11, 2, 6, 1);
    box(light, 8, 6, 1, 8);
  } else if (hat === "elder") {
    // Tall, up to a blunt point, with points on the shoulders and only the dark inside
    if (side) {
      poly(main, [12, -4], [17, -5], [22, 1], [25, 7], [25, 18], [21, 23], [12, 22], [5, 20], [7, 8]);
      poly(dark, [12, -4], [9, 2], [9, 19], [5, 20], [7, 8]);
      poly(dark, [21, 6], [25, 7], [25, 18], [20, 19], [19, 11]);
      poly(trim, [23, 8], [25, 8], [25, 16], [23, 17], [21, 12]);
      line(light, 15, -2, 19, 4);
      line(dark, 9, 20, 20, 21);
    } else {
      poly(main, [13, -4], [19, -4], [24, 3], [25, 13], [29, 20], [16, 24], [3, 20], [7, 13], [8, 3]);
      poly(dark, [19, -4], [24, 3], [25, 13], [29, 20], [23, 22], [22, 12], [21, 4]);
      line(light, 12, 0, 10, 6);
      if (back) line(dark, 15, 0, 15, 20);
      else {
        poly(dark, [11, 6], [21, 6], [24, 11], [22, 18], [16, 21], [10, 18], [8, 11]);
        poly(trim, [12.5, 7.5], [19.5, 7.5], [22, 11.5], [20, 16], [16, 17.5], [12, 16], [10, 11.5]);
        line(light, 5, 20, 16, 23);
      }
    }
  } else if (hat === "crystal") {
    drawCrystalHelm({ box, poly, line }, { main, trim, dark, light, side, back });
  } else if (hat in BARROWS_HELMS) {
    BARROWS_HELMS[hat]({ box, round, poly, line }, { main, trim, dark, light, side, back });
  } else if (hat === "voidmelee") {
    // A black dome with silver streaks, and a silver mask round the eyes with straps down to the jaw
    const grey = shade(trim, 0.68);
    if (side) {
      poly(dark, [7, 8], [14, 8], [13, 13], [12, 19], [8, 18]);
      poly(main, [7, 7], [8, 0], [12, -4], [18, -4], [22, -1], [24, 7]);
      poly(trim, [9, 0], [13, -4], [15, -4], [12, 3]), poly(trim, [16, -4], [19, -3], [18, 2]);
      box(trim, 7, 6, 18, 2), box(grey, 7, 8, 18, 1);
      box(trim, 16, 9, 3, 5), box(trim, 22, 9, 3, 5), box(grey, 18, 13, 6, 1), box(trim, 10, 9, 6, 2);
      line(trim, 11, 11, 13, 16, 2), line(trim, 13, 16, 20, 19, 2);
    } else {
      for (const x of [6, 23]) box(dark, x, 8, 3, 10);
      if (back) box(dark, 7, 8, 18, 10);
      poly(main, [6, 7], [7, 1], [11, -4], [21, -4], [25, 1], [26, 7]);
      poly(dark, [21, -4], [25, 1], [26, 7], [22, 7]);
      poly(trim, [9, 1], [12, -4], [14, -4], [12, 3]), poly(trim, [23, 1], [20, -4], [18, -4], [20, 3]);
      box(trim, 6, 6, 20, 2), box(grey, 6, 8, 20, 1);
      if (back) line(grey, 16, 9, 16, 17);
      else {
        box(trim, 7, 9, 4, 5), box(trim, 21, 9, 4, 5), box(trim, 14, 9, 4, 5);
        box(grey, 9, 13, 14, 1), box(grey, 15, 14, 2, 1);
        for (const way of [-1, 1]) line(trim, 16 + way * 8 - (way > 0 ? 1 : 0), 14, 16 + way * 4 - (way > 0 ? 1 : 0), 19, 2);
      }
    }
  } else if (hat === "voidranger") {
    // A silver hat with a wide brim, and three bars across the face
    const grey = shade(main, 0.8);
    if (side) {
      poly(trim, [8, 7], [13, 7], [13, 18], [9, 17]), box("#3d2f10", 10, 8, 2, 9);
      for (const [y, x] of [[13, 25], [16, 25], [19, 23]]) box(main, 12, y, x - 12, 1), box(dark, 12, y + 1, x - 12, 1);
      box(main, 24, 13, 1, 4), box(main, 12, 8, 1, 12);
      poly(main, [8, 5], [10, -1], [13, -4], [19, -4], [22, 0], [24, 5]);
      poly(light, [11, 0], [14, -3], [17, -3], [14, 2]);
      poly(grey, [1, 8], [8, 3], [23, 3], [31, 8], [24, 7], [8, 7]);
      line(light, 9, 4, 22, 4);
    } else {
      if (back) box(trim, 8, 7, 16, 11), box("#3d2f10", 11, 8, 2, 9), box("#3d2f10", 19, 8, 2, 9);
      else {
        for (const x of [8, 23]) box(main, x, 7, 1, 11);
        for (const [y, x] of [[13, 8], [16, 8], [19, 10]]) box(main, x, y, 32 - 2 * x, 1), box(dark, x, y + 1, 32 - 2 * x, 1);
      }
      poly(main, [7, 5], [9, -1], [13, -4], [19, -4], [23, -1], [25, 5]);
      poly(light, [10, 0], [13, -3], [17, -3], [13, 2]);
      poly(dark, [19, -4], [23, -1], [25, 5], [22, 5]);
      poly(grey, [2, 8], [7, 3], [25, 3], [30, 8], [23, 7], [9, 7]);
      line(light, 8, 4, 21, 4);
    }
  } else if (hat === "voidmage") {
    // A black hood with jagged edges and a horn that curls back off the top, lined with silver
    if (side) {
      poly(main, [13, -2], [11, -7], [6, -9], [2, -6], [2, -2], [5, -5], [8, -4], [9, 1]);
      line(trim, 9, 0, 13, -2);
      poly(main, [9, -1], [15, -5], [20, -4], [24, 1], [25, 6], [20, 6], [17, 9], [16, 20], [12, 22], [6, 19], [7, 14], [2, 10], [7, 7], [5, 3]);
      poly(dark, [9, -1], [11, 6], [11, 21], [6, 19], [7, 14], [2, 10], [7, 7], [5, 3]);
      line(light, 14, -3, 19, -2);
      line(trim, 24, 6, 20, 6, 1.5), line(trim, 20, 6, 17, 9, 1.5), line(trim, 17, 9, 16, 20, 1.5);
    } else {
      poly(main, [12, -3], [10, -7], [13, -10], [18, -9], [15, -7], [19, -3]);
      line(trim, 12, -3, 18, -3);
      const outer = [[10, -3], [21, -4], [25, 0], [25, 5], [29, 9], [26, 12], [27, 19], [23, 22]];
      const other = [[9, 22], [5, 19], [6, 12], [3, 9], [7, 5], [7, 0]];
      if (back) poly(main, ...outer, [16, 23], ...other), line(dark, 16, -2, 16, 21), poly(dark, [21, -4], [25, 0], [25, 5], [29, 9], [26, 12], [27, 19], [23, 22], [22, 8]);
      else {
        poly(main, ...outer, [23, 9], [20, 6], [12, 6], [9, 9], ...other);
        poly(dark, [21, -4], [25, 0], [25, 5], [29, 9], [26, 12], [27, 19], [23, 22], [23, 5]);
        for (const way of [-1, 1]) {
          const x = (n) => 16 + way * n - (way > 0 ? 1 : 0);
          line(trim, x(7), 21, x(7), 9, 1.5), line(trim, x(7), 9, x(4), 6, 1.5);
        }
        line(trim, 12, 6, 20, 6, 1.5);
      }
      line(light, 11, -1, 15, -2);
    }
  } else if (hat === "chef") {
    // A puffy top on a tall band
    for (const [x, y, w] of [[5, -4, 11], [16, -4, 11], [10, -7, 12]]) oval(main, x, y, w, 9);
    box(main, 9, 0, 14, 7);
    box(shade(main, 0.82), 21, 1, 2, 6);
    for (const x of [12, 16, 20]) box(shade(main, 0.75), x, -1, 1, 4);
    box(light, 12, -5, 5, 1);
    box(light, 7, -2, 3, 1);
    box(dark, 9, 3, 14, 1);
    box(dark, 9, 7, 14, 1);
  } else if (hat === "santa") {
    // Red, with white fur round it, and a tip that flops over with a ball of fur on the end
    const fur = shade(trim, 0.72);
    if (side) {
      poly(main, [7, 6], [8, -2], [12, -6], [18, -6], [23, -1], [25, 6]);
      poly(dark, [7, 6], [8, -2], [11, -5], [10, 0], [6, 3], [5, 7]), poly(main, [9, -3], [12, -6], [13, -3], [8, 2], [5, 3]);
      line(light, 14, -4, 18, -4);
      round(trim, 7, 4, 19, 5, 1), box(fur, 7, 7, 19, 2), box(fur, 7, 4, 3, 5);
      return oval(fur, 2, 2, 6, 6), oval(trim, 2, 2, 5, 5);
    }
    const x = (n) => (back ? 32 - n : n); // The ball hangs on the same side of them.
    poly(main, [7, 6], [8, -1], [12, -6], [19, -7], [24, -3], [25, 6]);
    poly(dark, [x(18), 0], [x(21), -6], [x(25), -3], [x(28), 3], [x(23), 6], [x(19), 5]);
    poly(main, [x(16), -6], [x(21), -6], [x(26), -2], [x(28), 3], [x(24), 2], [x(20), -2]);
    line(light, 11, -2, 14, -5);
    round(trim, 6, 4, 20, 5, 1), box(fur, 6, 7, 20, 2), box(fur, 22, 4, 4, 5);
    oval(fur, x(27) - 3, 2, 7, 7), oval(trim, x(27) - 3, 2, 6, 6);
  } else if (hat === "hween") {
    // A devil's face, with thin horns, slanted black eyes and two fangs
    const [deep, bone] = ["#140c0c", "#e6e2d6"];
    if (side) {
      poly(shade(trim, 0.75), [11, 1], [15, -1], [10, -9]), poly(trim, [15, 1], [19, -1], [16, -10]);
      poly(main, [7, 7], [8, 1], [12, -2], [19, -2], [24, 2], [25, 9], [27, 13], [25, 15], [24, 21], [12, 21], [8, 16]);
      poly(dark, [7, 7], [8, 1], [11, -1], [11, 14], [13, 21], [12, 21], [8, 16]);
      line(light, 14, 0, 19, 0), poly(deep, [19, 10], [24, 7.5], [25, 10], [21, 11.5]);
      return poly(bone, [20, 15], [25, 15], [25, 20], [23, 17], [21, 20.5]);
    }
    for (const way of [-1, 1]) {
      const at = (...points) => points.map(([a, y]) => [16 + way * a, y]);
      poly(way < 0 ? trim : shade(trim, 0.8), ...at([4, 0], [8, 3], [11, -9]));
    }
    poly(main, [7, 6], [8, 1], [12, -2], [20, -2], [24, 1], [25, 6], [25, 13], [22, 17], [22, 22], [10, 22], [10, 17], [7, 13]);
    poly(dark, [20, -2], [24, 1], [25, 6], [25, 13], [22, 17], [22, 22], [19, 22], [21, 12]);
    line(light, 10, 3, 13, 0);
    if (back) return line(dark, 16, 0, 16, 20);
    for (const way of [-1, 1]) {
      const at = (...points) => points.map(([a, y]) => [16 + way * a, y]);
      poly(deep, ...at([1.5, 9.5], [7, 6.5], [8, 9], [6, 11], [2, 11]));
      poly(way < 0 ? bone : shade(bone, 0.85), ...at([0.5, 15.5], [5, 15.5], [4.5, 19], [3.5, 22], [2, 18]));
    }
    poly(light, [14.5, 10], [17, 10], [18.5, 13.5], [13.5, 13.5]), box(dark, 14, 13, 4, 1);
  } else if (hat === "goblin") {
    // A whole head: bald, with a heavy brow, a flat nose, tall ears and one earring
    const [deep, ear] = [shade(main, 0.42), shade(main, 0.8)];
    if (side) {
      poly(main, [7, 10], [8, 4], [12, 0], [19, 0], [24, 4], [25, 9], [24, 13], [24, 18], [21, 22], [15, 21], [11, 18], [8, 15]);
      poly(dark, [7, 9], [10, 9], [12, 16], [16, 21], [11, 18], [8, 15]);
      poly(light, [12, 2], [18, 1], [21, 3], [14, 5]);
      poly(dark, [18, 8], [27, 7], [27, 9.5], [18, 10]);
      box("#f1f3e4", 21, 10, 4, 1);
      poly(main, [23, 10], [28, 14], [27, 16], [22, 16]), poly(dark, [23, 15], [27, 15], [26, 17], [23, 17]);
      box(deep, 20, 18, 5, 1), box(deep, 19, 19, 1, 1);
      poly(ear, [15, 14], [17, 8], [12, 1], [7, -5], [8, 4], [11, 13]);
      poly(deep, [14, 11], [14, 7], [10, 0], [11, 8]);
      box(trim, 12, 14, 3, 3), box(ear, 13, 15, 1, 1);
    } else {
      const both = (color, ...points) => {
        for (const way of [-1, 1]) poly(color, ...points.map(([x, y]) => [16 + way * x, y]));
      };
      both(ear, [7, 14], [7, 6], [11, 1], [14, -5], [13.5, 4], [10, 13]);
      both(back ? dark : deep, [8, 11], [8.5, 7], [11.5, 3], [13, -1], [12, 5], [10, 10]);
      poly(main, [7, 10], [8, 4], [12, 0], [20, 0], [24, 4], [25, 10], [23, 15], [21, 20], [18, 22], [14, 22], [11, 20], [9, 15]);
      poly(dark, [22, 3], [24, 4], [25, 10], [23, 15], [21, 20], [19, 21], [21, 14]);
      poly(light, [11, 3], [14, 1], [18, 1], [14, 4]);
      if (back) poly(dark, [12, 17], [20, 17], [18, 19], [14, 19]), box(trim, 6, 13, 3, 3), box(ear, 7, 14, 1, 1);
      else {
        both(dark, [1, 10], [2, 8], [9, 6], [9, 8.5], [3, 10.5]);
        for (const x of [9, 18]) box(deep, x, 9, 5, 3), box("#f1f3e4", x, 10, 5, 1);
        poly(light, [14.5, 9], [17, 9], [18, 15], [13, 15]);
        poly(dark, [17, 9], [18, 9], [20, 15], [17.5, 16]);
        for (const x of [13, 18]) box(deep, x, 15, 1, 1);
        line(dark, 11, 14, 10, 17), line(deep, 21, 14, 21, 17);
        box(deep, 13, 18, 7, 1), box(deep, 12, 19, 1, 1), box(deep, 20, 19, 1, 1);
        box(light, 14, 20, 3, 1);
        box(trim, 23, 13, 3, 3), box(ear, 24, 14, 1, 1);
      }
    }
  } else if (hat === "neitiznot") {
    // A steel cap bound in gold, with a nose guard, long cheek plates and two tall wings
    const [gold, glint] = [shade(trim, 0.72), shade(trim, 1.25)];
    if (side) {
      poly(main, [8, 0], [9, -1], [14, -4], [19, -3], [23, 1], [24, 8], [8, 8]);
      poly(light, [11, -1], [14, -3], [17, -3], [13, 1]);
      line(trim, 9, -1, 14, -4), line(trim, 14, -4, 19, -3), line(trim, 19, -3, 23, 1);
      box(trim, 8, 6, 17, 2), box(gold, 8, 7, 17, 1);
      box(trim, 23, 8, 2, 5), box(gold, 24, 9, 1, 4);
      poly(main, [10, 8], [18, 8], [17, 14], [15, 22], [12, 20], [10, 14]);
      poly(dark, [10, 8], [12, 8], [13, 20], [11, 17]);
      line(trim, 18, 8, 17, 14), line(trim, 17, 14, 15, 21);
      poly(dark, [10, 7], [15, 7], [14, -4], [7, -15], [6, -6], [8, 1]);
      poly(light, [10, 5], [12, 5], [10, -4], [7, -13], [7, -6]);
      line(trim, 15, 6, 14, -4), line(trim, 14, -4, 8, -13);
      line(glint, 10, 9, 15, 9);
    } else {
      const both = (color, ...points) => {
        for (const way of [-1, 1]) poly(color, ...points.map(([x, y]) => [16 + way * x, y]));
      };
      const lines = (color, a, b, x, y) => {
        for (const way of [-1, 1]) line(color, 16 + way * a - (way > 0 ? 1 : 0), b, 16 + way * x - (way > 0 ? 1 : 0), y);
      };
      both(dark, [6, 7], [10, 7], [14, -4], [15, -15], [10, -7], [7, 1]);
      both(light, [8, 5], [9.5, 5], [13, -4], [14.5, -12], [10.5, -5]);
      lines(trim, 7, 4, 10, -6), lines(trim, 10, -6, 15, -14);
      both(main, [4.5, 8], [9, 8], [9, 17], [7, 23], [5.5, 17]);
      both(dark, [8, 8], [9, 8], [9, 17], [7.5, 21]);
      lines(trim, 5, 8, 6, 17), lines(trim, 6, 17, 7, 22);
      poly(main, [8, 8], [8, 2], [11, -2], [15, -4], [17, -4], [21, -2], [24, 2], [24, 8]);
      poly(dark, [21, -2], [24, 2], [24, 8], [21, 8]);
      line(light, 10, 1, 13, -2), line(light, 10, 2, 10, 5);
      box(trim, 15, -4, 2, 11), box(gold, 16, -3, 1, 10);
      box(trim, 7, 6, 18, 2), box(gold, 7, 7, 18, 1);
      box(glint, 9, 6, 5, 1);
      if (!back) box(trim, 15, 7, 2, 7), box(gold, 16, 8, 1, 6);
    }
  } else if (hat === "ranger") {
    // A soft green cap, with the brim folded to a beak in front and a feather behind
    const quill = shade(trim, 1.5);
    if (side) {
      poly(trim, [12, 3], [6, -1], [-1, -7], [3, -8], [9, -6], [15, 0]);
      line(quill, 13, 1, 1, -7);
      poly(main, [7, 7], [8, 0], [13, -4], [19, -3], [23, 2], [25, 7]);
      poly(light, [10, 1], [14, -3], [18, -2], [14, 1]);
      poly(dark, [5, 2], [6, 9], [18, 10], [33, 8], [23, 4], [13, 5]);
      line(light, 6, 2, 13, 5), line(light, 14, 5, 30, 7);
    } else {
      if (!back) poly(trim, [21, 3], [23, -4], [29, -10], [29, -5], [26, 2]), line(quill, 22, 2, 28, -8);
      poly(main, [7, 7], [8, 0], [13, -4], [20, -4], [24, 0], [25, 7]);
      poly(light, [10, 1], [14, -3], [18, -3], [13, 1]);
      if (back) {
        poly(dark, [5, 2], [16, 6], [27, 2], [26, 9], [16, 11], [6, 9]);
        poly(trim, [14, 4], [8, -4], [6, -10], [10, -8], [17, 2]);
        line(quill, 15, 3, 7, -8);
      } else {
        poly(dark, [4, 8], [8, 3], [16, 7], [24, 3], [28, 8], [16, 11]);
        line(light, 5, 7, 8, 4), line(light, 8, 4, 16, 8), line(light, 16, 8, 24, 4), line(light, 24, 4, 27, 7);
      }
    }
  } else if (hat === "horned") {
    const [steel, bone] = ["#8b8b98", trim];
    const horn = (way) => {
      const at = (points) => points.map(([x, y]) => [16 + way * x, y]);
      poly(bone, ...at([[6, 3], [11, 2], [12, -5], [15, -1], [14, 5], [10, 7], [6, 7]]));
      line(shade(bone, 0.7), 16 + way * 7, 6, 16 + way * 11, 5);
    };
    if (!side) horn(-1), horn(1);
    round(steel, 8, 1, 16, 8, 3);
    box("#b4b4c0", 11, 2, 6, 1);
    box("#6a6a72", 8, 6, 16, 2);
    for (const x of [10, 15, 20]) box("#d0d0da", x, 6, 1, 1);
    if (!back) box("#6a6a72", side ? 22 : 15, 8, 2, 5);
    if (side) {
      // The near horn curls up from beside the ear
      poly(bone, [12, 7], [11, 3], [8, 0], [7, -6], [11, -3], [16, 1], [17, 7]);
      line(shade(bone, 0.7), 14, 6, 10, -1);
    }
  } else if (hat === "party") {
    poly(trim, [7, 7], [7, -2], [10, 2], [13, -4], [16, 2], [19, -4], [22, 2], [25, -2], [25, 7]);
    box(shade(trim, 1.25), 8, 3, 15, 1);
    box(shade(trim, 0.7), 7, 6, 18, 1);
    for (const x of [10, 16, 22]) box(shade(trim, 0.7), x, 2, 1, 4);
  } else if (hat === "bandana") {
    round(trim, 8, 2, 16, 7, 3);
    box(shade(trim, 1.3), 11, 3, 6, 1);
    box(shade(trim, 0.7), 8, 8, 16, 1);
    for (const [x, y] of [[11, 6], [15, 5], [20, 6]]) box("#f4f0e4", x, y, 1, 1);
    if (side) {
      poly(trim, [9, 6], [9, 10], [5, 16], [2, 14], [6, 8]);
      line(shade(trim, 0.7), 8, 9, 4, 14);
      round(shade(trim, 0.85), 7, 6, 3, 4, 1);
    } else if (back) {
      poly(trim, [15, 9], [17, 9], [21, 16], [17, 15], [16, 12], [14, 17], [11, 15]);
      round(shade(trim, 0.8), 14, 7, 4, 3, 1);
    }
  }
}

// Sprites leave room round a 32 by 48 person for tall hats, long strides and
// raised weapons. Draw them with drawPerson, which allows for it.
const ROOM_LEFT = 38;
const ROOM_TOP = 30;
const ROOM_BELOW = 24; // Only when acting something out
const STEPS = 8; // Pictures in one full stride of two steps

// A person with their feet at the bottom. dir: "down", "up", "left" or
// "right". step: null standing, or how far through a stride, from 0 to 1.
// pose: from POSES in emotes.js, for someone standing still.
function drawBody(canvas, s, dir, step = null, running = false, pose = {}) {
  const c = canvas.getContext("2d");
  c.save();
  const flipped = dir === "left";
  if (flipped) {
    c.translate(canvas.width, 0);
    c.scale(-1, 1);
    dir = "right";
  }
  c.translate(ROOM_LEFT, ROOM_TOP);
  // Sheer robes make everything below the neck see-through. That is drawn on a veil
  // of its own, in one piece, and laid over whatever is behind it.
  const veil = s.sheer ? newCanvas(canvas.width, canvas.height).getContext("2d") : null;
  veil?.setTransform(c.getTransform());
  let on = c;
  const shift = (x, y) => (c.translate(x, y), veil?.translate(x, y));
  const tools = pen(veil ? { set fillStyle(color) { on.fillStyle = color; }, fillRect: (...area) => on.fillRect(...area) } : c);
  const solidly = (draw) => {
    const was = on;
    on = c;
    draw();
    on = was;
  };
  const held = []; // What goes in front of the veil
  const layVeil = () => {
    if (!veil) return;
    for (const one of [c, veil]) one.save(), one.resetTransform();
    outline(veil.canvas);
    c.globalAlpha = s.sheer;
    c.drawImage(veil.canvas, 0, 0);
    veil.clearRect(0, 0, canvas.width, canvas.height);
    for (const one of [c, veil]) one.restore();
    on = c;
    for (const draw of held.splice(0)) draw();
  };
  const { box, round, poly, line, oval } = tools;
  const side = dir === "right";
  const front = dir === "down";
  const back = dir === "up";
  const still = step === null;
  const { main, trim, leg, skin, hair } = s;
  const [dark, light] = [shade(main, 0.68), shade(main, 1.22)];
  const [legDark, legLight] = [shade(leg, 0.68), shade(leg, 1.25)];
  const [skinDark, skinLight] = [shade(skin, 0.78), shade(skin, 1.1)];
  const flesh = veil ? main : skin; // Below the neck
  const shoe = s.boots ? s.shoe : veil ? main : s.feet === "Bare" ? skin : s.shoe;
  const gown = s.legs === "Skirt" || s.legs === "Robe";

  // You rise as one leg passes the other, twice a stride.
  const bob = still ? (pose.bob ?? 0) : -Math.round((1 - Math.cos(step * 4 * Math.PI)) * (running ? 1 : 0.5));
  const lean = side && running && !still ? 1 : 0;

  // An arm or a leg through some points. colorAt says what covers it, from 0
  // at the body to 1 at the far end.
  const limb = (points, wide, colorAt) => {
    const spans = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
    const total = spans.reduce((a, b) => a + b, 0);
    let before = 0;
    spans.forEach((span, i) => {
      const [[ax, ay], [bx, by]] = [points[i], points[i + 1]];
      const count = Math.max(1, Math.round(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
      const along = (draw) => {
        for (let n = 0; n <= count; n++) draw(ax + ((bx - ax) * n) / count, ay + ((by - ay) * n) / count, (before + (span * n) / count) / total);
      };
      if (Math.abs(by - ay) >= 1.4 * Math.abs(bx - ax)) {
        along((x, y, q) => {
          const color = colorAt(q);
          const from = Math.round(x - wide / 2);
          box(color, from, y, wide, 1);
          box(shade(color, 1.2), from + 1, y, 1, 1);
          box(shade(color, 0.74), from + wide - 2, y, 2, 1);
        });
      } else {
        // Slanting, so in round strokes: shadow, colour, then light
        const half = Math.floor(wide / 2);
        along((x, y, q) => round(shade(colorAt(q), 0.74), Math.round(x) - half, Math.round(y) - half, wide, wide, 1));
        along((x, y, q) => round(colorAt(q), Math.round(x) - half, Math.round(y) - half, wide - 1, wide - 2, 1));
        along((x, y, q) => box(shade(colorAt(q), 1.2), Math.round(x), Math.round(y) - half, 1, 1));
      }
      before += span;
    });
  };

  // ----- Legs and feet: 0 is the near or left one, 1 the other -----
  const legColor = (tone) => (q) => {
    if (s.boots) return q > (s.boots.low ?? 0.42) ? shade(shoe, tone) : legCloth(tone, q);
    if (s.feet === "Boots" && q > 0.55) return shade(shoe, (q < 0.66 ? 1.35 : 1) * tone);
    return legCloth(tone, q);
  };
  const legCloth = (tone, q) => {
    if (gown && s.greave && q > 0.5) return shade(q < 0.78 ? s.greave.top : s.greave.main, tone);
    if (gown || (s.legs === "Shorts" && q > 0.5)) return shade(flesh, tone);
    if (s.legs === "Crystal" && q > 0.42) return shade(q > 0.55 && q < 0.75 ? main : trim, tone);
    if (s.legs === "Shorts" && q > 0.4) return shade(leg, 0.7 * tone);
    if (s.legs === "Loincloth") return shade(q > 0.12 ? skin : leg, tone);
    if (s.legs === "Striped" && Math.floor(q * 11) % 3 === 2) return shade(leg, 0.66 * tone);
    return shade(leg, tone);
  };
  const feet = [0, 1].map((i) => {
    if (still) return { x: side ? (i ? 2 : -1) : 0, up: pose.legs?.[i] ?? 0, tilt: 0, forward: 0, bend: 0 };
    const at = (step + i / 2) % 1;
    const reach = running ? 8 : 5.5;
    const forward = Math.cos(at * 2 * Math.PI); // 1 in front, -1 behind
    if (at < 0.5) {
      // On the ground, sliding back under the body
      const part = at * 2;
      return { x: reach * (1 - 2 * part), up: 0, tilt: part < 0.1 ? 1 : part > 0.7 ? -1 : 0, forward, bend: 0.8 };
    }
    // Swinging forward again, heel first
    const part = at * 2 - 1;
    const up = Math.sin(Math.PI * part ** 0.75) * (running ? 6 : 3);
    const eased = (1 - Math.cos(Math.PI * part)) / 2;
    return { x: reach * (2 * eased - 1), up, tilt: part < 0.5 ? -2 : part > 0.8 ? 1 : 0, forward, bend: 1 + Math.sin(Math.PI * part) * (running ? 4 : 2.5) };
  });
  // One scale of dragonhide
  const drawScale = (color, x, y) => (box(color, x + 1, y - 1, 1, 5), box(color, x, y, 3, 3), box(shade(color, 0.7), x + 2, y + 1, 1, 2));
  const drawLeg = (i) => {
    const { x, up, tilt, forward, bend } = feet[i];
    const tone = side && i ? 0.72 : 1;
    const shoeColor = shade(shoe, tone);
    const toeColor = shade(s.boots?.toe ?? shoe, tone);
    if (side) {
      const hip = [16 + (still ? x : 0), 33 + bob];
      const ankle = [16 + x, 44 - up];
      const middle = [(hip[0] + ankle[0]) / 2 + (gown ? 0 : bend), (hip[1] + ankle[1]) / 2 - bend / 4];
      if (s.boots?.wing) {
        // Behind the heel, with a claw at its tip
        const at = (...points) => points.map(([a, b]) => [ankle[0] + a, ankle[1] + b]);
        poly(shade(s.boots.wing, tone), ...at([-2, 2], [-3, -2], [-6, -3], [-8, -1], [-6, 0], [-4, 2]));
        line(shade(s.boots.wing, 1.5 * tone), ...at([-4, -2])[0], ...at([-6, -2.5])[0]);
        box(shade(s.boots.spike, tone), ...at([-8, -1])[0], 1, 2);
      }
      if (s.legs !== "Robe") limb([hip, middle, ankle], 7, legColor(tone));
      if (s.legs === "Scaled" && !i) for (const q of s.boots ? [0.45] : [0.4, 1]) drawScale(s.scale, Math.round(hip[0] + (middle[0] - hip[0]) * q) - 1, Math.round(hip[1] + (middle[1] - hip[1]) * q) - 1);
      if (s.legs === "Patched" && !i) {
        round(legLight, middle[0] - 2, middle[1] - 2, 4, 4, 0);
        for (const d of [-2, 0]) box(legDark, middle[0] + d, middle[1] - 3, 1, 1), box(legDark, middle[0] + d + 1, middle[1] + 2, 1, 1);
      }
      if (s.knee) round(shade(s.knee, tone), Math.round(middle[0]) - 3, Math.round(middle[1]) - 2, 6, 5, 2), box(shade(s.knee, 1.3 * tone), Math.round(middle[0]) - 1, Math.round(middle[1]) - 1, 2, 1);
      const [left, top] = [Math.round(ankle[0]) - 4, Math.round(ankle[1])];
      const [heel, toe] = [tilt < 0 ? tilt : 0, tilt > 0 ? -1 : 0];
      box(shade(shoeColor, 0.6), left, top + heel, 5, 4);
      box(shoeColor, left, top + heel, 5, 3);
      box(shade(toeColor, 0.6), left + 4, top + toe + 1, 5, 3);
      box(toeColor, left + 4, top + toe + 1, 5, 2);
      box(shade(toeColor, 1.3), left + 4, top + toe + 1, 3, 1);
      if (s.boots?.instep) box(shade(s.boots.instep, tone), left + 4, top + toe, 3, 2);
      if (s.boots?.low && s.legs !== "Robe") {
        // Round the ankle, with spikes that stand up from it
        const [x, y] = [Math.round(ankle[0] + (middle[0] - ankle[0]) * 0.6), Math.round(ankle[1] - 3)];
        box(shade(s.boots.cuff, tone), x - 4, y, 7, 2);
        for (const a of [-2, 1]) box(shade(s.boots.spike, tone), x + a, y - 1, 1, 2);
      } else if (s.boots && s.legs !== "Robe") {
        const [x, y] = [0, 1].map((n) => Math.round(hip[n] + (middle[n] - hip[n]) * 0.86));
        box(shade(s.boots.cuff, tone), x - 4, y, 7, 2);
        box(shade(s.boots.cuff, 0.7 * tone), x + 1, y, 2, 2);
        if (s.boots.plate && !i) box(s.boots.plate, Math.round((middle[0] + ankle[0]) / 2) + 2, Math.round((middle[1] + ankle[1]) / 2), 1, 3);
      }
      if (s.feet === "Bare") box(skinDark, left + 7, top + toe + 2, 1, 1);
      return;
    }
    // Towards you is lower on the screen.
    const near = (front ? forward : -forward) - 1;
    const x0 = i ? 16 : 9;
    const foot = Math.round(44 + (still ? 0 : near) - up);
    if (s.boots?.wing) {
      // Out past the heel, on the outer side
      const at = (...points) => points.map(([a, b]) => [i ? x0 + 6 + a : x0 + 1 - a, foot + b]);
      poly(s.boots.wing, ...at([-1, 2], [-1, -2], [2, -3], [4, -1], [2, 0], [1, 2]));
      line(shade(s.boots.wing, 1.5), ...at([0, -2])[0], ...at([2, -2.5])[0]);
      box(s.boots.spike, ...at([i ? 3 : 4, -1])[0], 1, 2);
    }
    limb([[x0 + 3.5, 33 + bob], [x0 + 3.5, foot]], 7, legColor(1));
    if (!gown && s.feet !== "Boots" && s.legs !== "Shorts" && s.legs !== "Crystal") box(shade(leg, 0.82), x0 + 2, Math.round((33 + bob + foot) / 2) + 1, 3, 1);
    if (s.legs === "Scaled") for (const [x, y] of [[1, 36], [4, 39]]) if (!s.boots || y < 38) drawScale(s.scale, x0 + x, y);
    if (s.legs === "Patched") {
      box(legLight, x0 + 1 + i, 36, 4, 3);
      for (const d of [0, 2]) box(legDark, x0 + 1 + i + d, 35, 1, 1), box(legDark, x0 + 2 + i + d, 39, 1, 1);
    }
    if (s.knee && !back) round(shade(s.knee, 0.72), x0, 36, 7, 5, 2), round(s.knee, x0, 36, 6, 4, 2), box(shade(s.knee, 1.3), x0 + 2, 37, 2, 1);
    const sole = back ? shoe : toeColor;
    round(sole, x0, foot, 7, 4, 1);
    box(shade(sole, 1.35), x0 + 1, foot, 3, 1);
    box(shade(sole, 0.6), x0 + 1, foot + 3, 5, 1);
    if (s.boots?.low) {
      const top = foot - 3;
      box(s.boots.cuff, x0, top, 7, 2);
      if (front) box(s.boots.instep, x0 + 2, foot - 1, 3, 2), box(shade(s.boots.instep, 0.75), x0 + 4, foot - 1, 1, 2);
      for (const a of [1, 5]) box(s.boots.spike, x0 + a, top - 1, 1, 2);
    } else if (s.boots) {
      const top = Math.round(33 + bob + (foot - 33 - bob) * 0.42);
      box(s.boots.cuff, x0 - (i ? 0 : 1), top, 8, 2);
      box(shade(s.boots.cuff, 0.7), x0 + (i ? 6 : 5), top, 2, 2);
      if (s.boots.plate && front) box(s.boots.plate, x0 + 3, top + 3, 1, 1), box(s.boots.plate, x0 + 2, top + 4, 3, 2), box(shade(s.boots.plate, 0.75), x0 + 4, top + 4, 1, 2);
    }
    if (s.feet === "Bare" && front) for (const d of [2, 4]) box(skinDark, x0 + d, foot + 2, 1, 1);
  };

  // ----- Arms, which swing against the legs -----
  const armColor = (tone, i) => (q) => {
    if (s.gloves && q > 0.62) return shade(q < 0.77 ? s.gloves.cuff : s.gloves.main, tone);
    if (s.hands === "Gloves" && q > 0.74) return shade(s.glove ?? s.shoe, (q < 0.82 ? 1.35 : 1) * tone);
    if (s.hands === "Long gloves" && q > 0.42) return shade(s.glove ?? s.shoe, (q < 0.5 ? 1.35 : 1) * tone);
    if (s.hands === "Bracers" && q > 0.48 && q < 0.76) return shade(s.bracer ?? "#a3a3b0", (q < 0.56 ? 1.25 : q > 0.69 ? 0.66 : 1) * tone);
    const sleeve = s.oneSleeve && i !== right ? 0.72 : s.sleeve ?? { "Short sleeves": 0.4, Bare: 0 }[s.arms] ?? 0.76;
    if (q >= sleeve) return shade(flesh, tone);
    if (s.cuff && q > sleeve - 0.2) return shade(s.cuff, tone);
    if (q > sleeve - 0.08) return shade(s.armMain ?? main, 0.58 * tone);
    if (s.arms === "Striped" && Math.floor(q * 14) % 3 === 2) return shade(trim, tone);
    return shade(s.armMain ?? main, tone);
  };
  // A two-handed sword is held in front, unless an emote needs the arms.
  const gripped = s.weapon && GEAR[s.weapon].bothHands && !(still && pose.arms);
  const right = back || flipped ? 1 : 0;
  const gripArm = (i) => {
    const { lean: out, leanSide, bothHands } = GEAR[s.weapon];
    const sway = still ? 0 : Math.round(Math.sin(step * 2 * Math.PI));
    const turn = ((side ? leanSide : out) * Math.PI) / 180;
    const down = i === right ? 0 : bothHands;
    const y = 28 + bob + down * Math.cos(turn);
    if (side) {
      const shoulder = [16 + lean, 20 + bob];
      return [shoulder, [16 + lean, 27 + bob], [23 + lean + sway - down * Math.sin(turn), y]];
    }
    // From the front, the right hand is on the left. From behind, the other way.
    const across = (x) => (right ? 32 - x : x);
    const hand = [across(9.5 + sway + down * Math.sin(turn)), y];
    return i === right ? [[across(5.5), 19 + bob], [across(3.5), 26 + bob], hand] : [[across(26.5), 19 + bob], [across(27.5), 27 + bob], hand];
  };
  // What they hold is as solid as ever: behind the veil in the far hand, and in front of it in the near one.
  const carry = (i, draw) => {
    if (!veil) draw();
    else if (armBehind(i)) solidly(draw);
    else held.push(draw);
  };
  const drawArm = (i) => {
    const forward = still ? 0 : -feet[i].forward;
    const tone = side && i ? 0.72 : side ? 0.92 : 1;
    let shoulder, elbow, hand;
    if (side) {
      const angle = forward * (running ? 0.95 : 0.55);
      const crook = still ? 0.12 : running ? 1.5 : 0.3 + 0.3 * Math.max(0, forward);
      shoulder = [16 + lean, 20 + bob];
      elbow = [shoulder[0] + 7 * Math.sin(angle), shoulder[1] + 7 * Math.cos(angle)];
      hand = [elbow[0] + 7 * Math.sin(angle + crook), elbow[1] + 7 * Math.cos(angle + crook)];
      if (still && pose.reach) [elbow, hand] = pose.reach[i].map(([a, b]) => [shoulder[0] + a, shoulder[1] + b]);
    } else {
      const way = i ? -1 : 1; // Towards the middle
      const x = i ? 26.5 : 5.5;
      const [inward, raised] = forward > 0 ? (running ? [4, 7] : [2, 3]) : running ? [1, 5] : [0, 1];
      const amount = Math.abs(forward);
      shoulder = [x, 19 + bob];
      hand = [x + way * inward * amount, 33 + bob - raised * amount];
      elbow = [x - way * amount * 0.6, (shoulder[1] + hand[1]) / 2];
      if (still && pose.arms) {
        const [ex, ey, hx, hy] = pose.arms[i];
        const mirror = (at) => (i ? 32 - at : at);
        [elbow, hand] = [[mirror(ex), ey + bob], [mirror(hx), hy + bob]];
      }
    }
    if (gripped) [shoulder, elbow, hand] = gripArm(i);
    limb([shoulder, elbow, hand], 5, armColor(tone, i));
    if (veil) {
      // The sleeve opens out wide, and is dark inside.
      const length = Math.hypot(hand[0] - elbow[0], hand[1] - elbow[1]) || 1;
      const [dx, dy] = [(hand[0] - elbow[0]) / length, (hand[1] - elbow[1]) / length];
      const at = (along, across) => [elbow[0] + dx * along - dy * across, elbow[1] + dy * along + dx * across];
      const end = length * 0.72;
      poly(shade(main, 0.92 * tone), at(-2, 2.5), at(end, 4.5), at(end, -4.5), at(-2, -2.5));
      line(shade(main, 1.2 * tone), ...at(0, 1.5), ...at(end - 1, 3));
      poly(shade(main, 0.3 * tone), at(end - 0.5, 4.5), at(end + 1.5, 3), at(end + 1.5, -3), at(end - 0.5, -4.5));
    }
    if (s.drape) {
      // Wide sleeves, whose ends hang down from the wrist
      const length = Math.hypot(hand[0] - elbow[0], hand[1] - elbow[1]) || 1;
      const [dx, dy] = [(hand[0] - elbow[0]) / length, (hand[1] - elbow[1]) / length];
      const at = (along, across, drop = 0) => [elbow[0] + dx * along - dy * across, elbow[1] + dy * along + dx * across + drop];
      const end = length * 0.72;
      const hang = Math.abs(dx) * 5;
      const [one, other] = dx < 0 ? [0, hang] : [hang, 0]; // Which edge is below
      poly(shade(main, 0.94 * tone), at(-3, 2.5), at(end, 4.5, one), at(end, -4.5, other), at(-3, -2.5));
      line(shade(main, 1.2 * tone), ...at(-1, 1.5), ...at(end - 1, 3, one * 0.7));
      if (s.band) poly(shade(s.band, tone), at(end - 3, 4, one * 0.7), at(end, 4.7, one), at(end, -4.7, other), at(end - 3, -4, other * 0.7));
      poly(shade(main, 0.42 * tone), at(end - 1, 4.5, one), at(end + 1, 3, one), at(end + 1, -3, other), at(end - 1, -4.5, other));
    }
    if (s.arms === "Shoulder guards") {
      const metal = shade(s.guard ? s.guard : s.torso === "Platebody" ? main : "#a3a3b0", tone);
      const [x, y] = [Math.round(shoulder[0] - 3.5), Math.round(shoulder[1]) - 1];
      round(metal, x, y, 7, 6, 2);
      box(shade(metal, 1.3), x + 2, y, 3, 1);
      box(shade(metal, 0.62), x, y + 4, 7, 1);
      if (s.rim) box(shade(s.rim, tone), x, y + 5, 7, 1);
      if (s.spikes === true || (s.spikes && (s.spikes === "right") === (i === right))) for (const [a, b] of side ? [[1, -3], [4, -3]] : i ? [[4, -3], [7, 0]] : [[2, -3], [-1, 0]]) poly(shade(s.spikeColor ?? "#c9c2a0", tone), [x + a, y + b], [x + 1.5, y + 3], [x + 5.5, y + 3]);
    }
    if (s.pauldron && i !== right) {
      const metal = shade(s.pauldron, tone);
      const [x, y] = [Math.round(shoulder[0]) - 4, Math.round(shoulder[1]) - 3];
      const out = side ? 0 : i ? 1 : -1; // Which way its spikes point
      for (const [a, b] of [[1, -4], [5, -4], [out < 0 ? -4 : 11, 1], [out < 0 ? -3 : 10, 6]].slice(0, side ? 2 : 4)) poly(shade("#d2cda8", tone), [x + a + out, y + b], [x + 1, y + 5], [x + 7, y + 3]);
      round(metal, x, y, 8, 8, 2);
      box(shade(metal, 1.3), x + 2, y, 4, 1);
      box(shade("#c3bd94", tone), x, y + 4, 8, 1);
      box(shade(metal, 0.65), x + 1, y + 7, 6, 1);
    }
    if (s.crest && i !== right) {
      // Verac's one tall plate, standing up beside the head
      const plate = shade(s.crest, tone);
      const [x, y] = [shoulder[0], shoulder[1]];
      const out = side ? -1 : i ? 1 : -1;
      const at = (...points) => points.map(([a, b]) => [x + out * a, y + b]);
      poly(plate, ...at([-3, 5], [-3, -4], [0, -10], [4, -8], [6, -1], [9, 6], [4, 6]));
      poly(shade(plate, 1.5), ...at([-1.5, 2], [-1.5, -4], [0.5, -8], [1.5, -3], [1, 3]));
    }
    if (s.fins) {
      // A plate round each arm, that sweeps out to a point
      const plate = shade(trim, tone);
      const [x, y] = [shoulder[0], shoulder[1]];
      const out = side || !i ? -1 : 1;
      const at = (...points) => points.map(([a, b]) => [x + out * a, y + b]);
      poly(plate, ...at([-3, 2], [2, 1], [side ? 6 : 7, -3], [4, 5], [-3, 6]));
      poly(shade(plate, 0.75), ...at([-3, 5], [3, 4], [side ? 6 : 7, -3], [4, 6], [-3, 6.5]));
      line(shade(plate, 1.2), ...at([-2, 2.5])[0], ...at([2, 1.5])[0]);
    }
    if (s.wings) {
      // White cloth that sweeps up to a point off each shoulder
      const white = shade(s.wings, tone);
      const [x, y] = [shoulder[0], shoulder[1] - 1];
      const out = side || !i ? -1 : 1;
      poly(shade(white, 0.72), [x - out * 3, y - 1], [x + out * 2, y - 2], [x + out * (side ? 7 : 8), y - 5], [x + out * 4, y + 3], [x - out * 2, y + 4]);
      poly(white, [x - out * 3, y - 1], [x + out * 2, y - 2], [x + out * (side ? 7 : 8), y - 5], [x + out * 3, y + 1], [x - out * 2, y + 2]);
    }
    if (s.weapon && GEAR[s.weapon].pair) {
      const way = side || i ? 1 : -1;
      const angle = Math.atan2(way * (hand[0] - elbow[0]), elbow[1] - hand[1]);
      carry(i, () => drawWeapon(tools, s.weapon, hand[0], hand[1], way, (angle * 180) / Math.PI));
    } else carry(i, () => holding(i, hand));
  };
  // ----- Weapon in the right hand, and shield on the left arm -----
  const fingers = (x, y) => round(s.hands.includes("loves") ? (s.glove ?? s.shoe) : flesh, Math.round(x) - 2, Math.round(y) - 1, 4, 3, 1);
  let weaponInFront = () => {};
  const holding = (i, [x, y], inFront = false) => {
    const tip = Math.round(y);
    if (s.weapon && i === right && (front || (side && !i)) && !inFront) {
      weaponInFront = () => holding(i, [x, y], true); // Over any hat, so it goes on last
    } else if (s.weapon && i === right) {
      const { lean, leanSide = lean, ahead = 0, turned } = GEAR[s.weapon];
      const tilt = pose.lean ?? (side ? leanSide : lean);
      drawWeapon(tools, s.weapon, x + (side && !gripped ? (GEAR[s.weapon].slab && still && pose.reach ? 0 : ahead) + (i ? 2 : 0) : 0), tip, side || i ? 1 : -1, tilt, undefined, pose.pull, GEAR[s.weapon].slab && side ? 0.45 : turned && side && pose.lean === undefined ? -1 : 1, pose.long);
      if (!back && !GEAR[s.weapon].slab) fingers(x, tip); // Round it
      if (gripped && !back) fingers(...gripArm(1 - i)[2]);
    }
    if (s.shield && i !== right && GEAR[s.shield].lean) {
      drawWeapon(tools, s.shield, x + (side && i ? 2 : 0), tip, side || i ? 1 : -1, side ? 60 : GEAR[s.shield].lean);
      if (!back) fingers(x, tip);
    } else if (s.shield && i !== right) drawShield(tools, s.shield, side ? x + (i ? 3 : 1) : x + (i ? 1 : -1), y - 4, side ? 0.7 : 1);
  };
  // Whether an arm or leg is on the far side of the body
  const behind = (forward, i) => (side ? i === 1 : (front ? forward : -forward) < -0.01);
  const armBehind = (i) => (gripped && !side ? back : back && i === right && s.weapon && GEAR[s.weapon].slab ? true : behind(still ? 0 : -feet[i].forward, i));

  // ----- Skill cape: behind you, so it goes on first or last -----
  const cape = typeof s.cape === "object" ? s.cape : CAPES[s.cape]; // The bots have plain ones.
  const drawCape = () => {
    if (cape.pack) return drawPack(tools, front ? 25 : side ? 1.5 : 7, 19 + bob - (still ? 0 : Math.abs(Math.sin(step * 2 * Math.PI))), 0.66, s.packColor, front ? -1 : 1, side);
    if (cape.quiver) {
      const y = bob - (still ? 0 : Math.abs(Math.sin(step * 2 * Math.PI)));
      if (side) return drawQuiver(tools, [6, 18 + y], [10, 34 + y], 4);
      return drawQuiver(tools, [front ? 23 : 9, 19 + y], [front ? 11 : 21, 34 + y], 5);
    }
    if (cape.rift) {
      const swing = still ? 0 : Math.max(0, Math.sin(step * 4 * Math.PI) + (running ? 4 : 2)) * 1.4;
      const sway = still ? 0 : Math.round(Math.sin(step * 2 * Math.PI) * 1.5);
      drawVoidCape(tools, 0, bob, side ? swing : sway, side);
      return box(cape.collar, side ? 11 : 9, 17 + bob, side ? 7 : 14, 2);
    }
    const [cloth, clothDark, clothLight] = [cape.color, shade(cape.color, 0.68), shade(cape.color, 1.25)];
    const swing = still ? 0 : Math.sin(step * 4 * Math.PI) + (running ? 4 : 2);
    const top = 19 + bob;
    if (side) {
      const out = Math.max(0, swing) * 1.4;
      const torn = (low) => (cape.torn ? [[10 - out / 3, low - 3], [8 - out / 2, low]] : []);
      poly(cape.trim, [12, top - 1], [15, top], [12, 43], ...torn(43), [4 - out, 43 - out / 2 - torn(3).length], [7 - out / 3, 28 + bob]);
      poly(cloth, [12, top], [14, top], [11, 41], ...torn(41), [5.5 - out, 41 - out / 2 - torn(3).length], [8 - out / 3, 28 + bob]);
      line(clothDark, 12, top + 4, 9 - out / 2, 40);
      if (cape.lava) {
        drawLava(tools, 20, 38, (y) => [y < 28 ? 12 - ((4 + out / 3) * (y - 19)) / 9 : 8 - out / 3 - ((2.5 + (out * 2) / 3) * (y - 28)) / 13, 14 - ((y - 19) * 3) / 22 - out / 4], bob);
        drawLavaHem(tools, [8 - out / 2], 42);
      }
      box(cape.collar ?? cape.trim, 11, top - 2, 7, 2);
      return;
    }
    const sway = still ? 0 : Math.round(Math.sin(step * 2 * Math.PI) * 1.5);
    // A torn hem hangs in points.
    const hem = (from, to, low) => (cape.torn ? [[to, low - 2], [to - 4, low + 1], [to - 7, low - 3], [16, low + 1], [from + 7, low - 3], [from + 4, low + 1], [from, low - 2]] : [[to, low], [from, low]]).map(([x, y]) => [x + sway, y]);
    poly(cape.trim, [8, top - 1], [24, top - 1], ...hem(4, 28, 43));
    poly(cloth, [9, top - 1], [23, top - 1], ...hem(6, 26, 41));
    poly(clothDark, [20, top], [23, top], ...(cape.torn ? [[26 + sway, 39], [22 + sway, 41]] : [[26 + sway, 41], [22 + sway, 41]]));
    if (front) return;
    if (cape.lava) {
      drawLava(tools, 19, 38, (y) => [9 - (y - 18) * 0.13 + ((y - 18) * sway) / 23, 23 + (y - 18) * 0.13 + ((y - 18) * sway) / 23], bob);
      drawLavaHem(tools, [9 + sway, 16 + sway, 23 + sway], 42);
      return box(cape.collar, 9, top - 2, 14, 3);
    }
    for (const x of [11, 20]) line(clothDark, x, top + 3, x + (x < 16 ? -2 : 1) + sway, 40);
    line(clothLight, 10, top + 1, 8 + sway, 39);
    if (cape.molten) {
      // Cracks of lava, brighter towards the bottom
      for (const [x, y, w, h] of [[10, 21, 5, 2], [17, 23, 6, 2], [13, 26, 2, 4], [9, 29, 6, 2], [18, 28, 2, 5], [20, 32, 5, 2], [13, 33, 7, 2], [8, 36, 6, 3], [17, 37, 8, 3]]) {
        box("#ff8a1f", x, y + bob, w, h);
        box(y > 30 ? "#fff3a0" : "#ffd23f", x + 1, y + bob, Math.max(1, w - 2), 1);
      }
    } else if (cape.torn) {
      // Darker rents run up from the hem, and the sign of the god is in the middle.
      for (const [x, y] of [[10, 30], [14, 34], [18, 34], [22, 31]]) poly(shade(cape.color, 0.6), [x, y + bob], [x + 1.5 + sway, 40], [x - 1.5 + sway, 40]);
      drawIcon(tools, cape.icon, shade(cape.color, 0.5), 13, 25 + bob);
      drawIcon(tools, cape.icon, cape.sign, 12, 24 + bob);
    } else if (cape.icon) {
      drawIcon(tools, cape.icon, shade(cape.trim, 0.55), 13, 26 + bob);
      drawIcon(tools, cape.icon, cape.trim, 12, 25 + bob);
    } else if (cape.badge) drawBadge(tools, cape.badge, 12, 25 + bob);
    // A band of colours above the hem
    cape.hem?.forEach((color, i) => box(color, 8 + i * 2.4 + sway, 36, 3, 3));
    box(cape.collar ?? cape.trim, 9, top - 2, 14, 2);
  };
  if (cape && front) drawCape();
  if (veil) on = veil;

  for (const i of [0, 1]) if (armBehind(i)) drawArm(i);
  for (const i of [0, 1].sort((a, b) => behind(feet[b].forward, b) - behind(feet[a].forward, a))) drawLeg(i);

  if (gown) {
    const robe = s.legs === "Robe";
    const [top, end] = [32 + bob, veil ? 44 : (s.hem ?? (robe ? 45 : 41))];
    const share = robe ? 1 : 0.6;
    const xs = feet.map(({ x }) => x * share);
    const [from, to] = side ? [10 + Math.min(-2, Math.min(...xs) + 1), 22 + Math.max(2, Math.max(...xs) - 0.5)] : veil || s.drape ? [4, 28] : [robe ? 7 : 6, robe ? 25 : 26];
    const [l, r] = side ? [10, 22] : [8, 24];
    const sway = side || still ? 0 : Math.sin(step * 2 * Math.PI);
    poly(leg, [l, top], [r, top], [to + sway, end], [from + sway, end]);
    poly(legDark, [r - 3, top], [r, top], [to + sway, end], [to - 4 + sway, end]);
    for (const q of [0.3, 0.6]) line(legDark, l + (r - l) * q, top + 3, from + (to - from) * q + sway, end - 2);
    line(legLight, l + 1, top + 2, from + 2 + sway, end - 3);
    const wide = (y) => [l + ((from + sway - l) * (y - top)) / (end - top), r + ((to + sway - r) * (y - top)) / (end - top)];
    const [a, b] = wide(end - 1.5);
    if (s.scales) {
      // Rows of scales, from that far down
      for (let y = top + s.scales.from, row = 0; y < end - 2; y += 3, row++) {
        const [l1, r1] = wide(y);
        for (let x = l1 + 1 + (row % 2 ? 2 : 0); x < r1 - 3; x += 4) poly(shade(s.scales.color, x > r1 - 6 ? 0.7 : 1), [x, y + 2], [x + 1.5, y - 1], [x + 3, y + 2]);
      }
    }
    if (s.studs) for (const [x, y] of side ? [[14, 35], [18, 37]] : [[11, 35], [20, 35], [15, 37]]) poly(s.studs, [x, y], [x + 3, y], [x + 1.5, y + 2.5]);
    if (s.slats) for (let x = a + 2; x < b - 2; x += 4) box(s.slats, x, top + 4, 2, end - top - 5);
    if (veil) {
      // A darker cloth hangs down over it.
      const [l1, r1] = side ? [17, 21] : [10, 22];
      const [l2, r2] = side ? [19, to - 1] : [9 + sway, 23 + sway];
      const low = back ? 41 : 40;
      poly(trim, [l1, top], [r1, top], [r2, low], [(l2 + r2) / 2, low - 1.5], [l2, low + 0.5]);
      line(shade(trim, 0.75), r1 - 1, top + 2, r2 - 1, low - 2);
      line(legLight, from + 1 + sway, end - 1, to - 5 + sway, end - 1);
    } else if (s.panel) {
      // A bright cloth that widens to the hem, which is fringed
      const [l1, r1, l2, r2] = side ? [19, 21, 18, b - 2] : [15, 17, 11, 21];
      poly(s.panel, [l1, top + 2], [r1, top + 2], [r2 + sway, end], [l2 + sway, end]);
      line(shade(s.panel, 1.35), l1, top + 5, l2 + 1 + sway, end - 3);
      for (let x = Math.round(a); x < Math.round(b); x++) box(shade(trim, x > b - 5 ? 0.8 : 1), x, end - 1 - (x % 2), 1, 2 + (x % 2));
    } else if (s.blocks) {
      // A darker hem, with pale blocks along it
      const [l1, r1] = wide(end - 6);
      poly(legDark, [l1, end - 6], [r1, end - 6], [to + sway, end], [from + sway, end]);
      for (let x = Math.round(a) + 1; x < b - 2; x += 6) box(shade(s.blocks, x > b - 7 ? 0.78 : 1), x, end - 3, Math.min(4, b - x), 3);
    } else box(s.torso === "Trimmed" ? trim : legDark, a, end - 2, Math.round(b) - Math.round(a), 1);
  }

  // Everything from here up moves with the body.
  shift(lean, bob);

  // ----- Torso -----
  const left = side ? 10 : 8;
  const wide = side ? 12 : 16;
  round(main, left, 18, wide, 17, 2);
  box(light, left + 1, 20, 1, 13);
  box(light, left + 2, 19, 5, 1);
  box(dark, left + wide - 3, 20, 3, 14);
  box(dark, left, 34, wide, 1);
  if (s.torso === "Trimmed") {
    box(trim, left, 30, wide, 2);
    box(shade(trim, 0.7), left, 31, wide, 1);
    if (front) {
      box(trim, 14, 18, 4, 17);
      box(shade(trim, 0.75), 17, 18, 1, 17);
    }
  } else if (s.torso === "Belted") {
    box("#54351a", left, 29, wide, 4);
    box("#7a4f28", left, 29, wide, 1);
    if (!back) {
      box("#e0b83a", side ? 19 : 14, 29, side ? 3 : 4, 4);
      box("#54351a", side ? 20 : 15, 30, side ? 1 : 2, 2);
    }
  } else if (s.torso === "Striped") {
    const stripe = shade(main, brightness(main) > 70 ? 0.6 : 1.7);
    for (const y of [21, 25, 29, 33]) {
      box(stripe, left, y - 1, wide, 2);
      box(shade(stripe, 0.75), left + wide - 3, y - 1, 3, 2);
    }
  } else if (s.torso === "Buttoned") {
    if (front) {
      box(dark, 18, 20, 1, 14);
      for (const y of [23, 26, 29, 32]) box(trim, 15, y, 2, 1);
      poly(trim, [11, 18], [21, 18], [18, 22], [16, 20], [14, 22]);
    } else box(trim, left + 2, 18, wide - 4, 1);
    box(dark, left, 33, wide, 1);
  } else if (s.torso === "Open vest") {
    if (front) {
      box(skin, 13, 18, 6, 17);
      box(skinDark, 16, 21, 1, 12);
      for (const y of [25, 28]) box(skinDark, 14, y, 4, 1);
      box(dark, 12, 19, 1, 16);
      box(dark, 19, 19, 1, 16);
    }
    if (side) {
      box(skin, 20, 19, 2, 15);
      box(dark, 19, 19, 1, 16);
    }
  } else if (s.torso === "Platebody") {
    const plate = shade(main, 1.12);
    if (side) round(plate, 12, 20, 9, 8, 2);
    else {
      round(plate, 9, 20, 7, 8, 1);
      round(plate, 16, 20, 7, 8, 1);
      box(dark, 16, 19, 1, 9);
      box(light, 10, 20, 4, 1);
      box(light, 18, 20, 3, 1);
    }
    for (const y of [28, 31]) {
      box(dark, left, y, wide, 1);
      box(light, left + 1, y + 1, wide - 4, 1);
    }
    box(trim, left, 34, wide, 1);
    box(trim, left + 3, 18, wide - 6, 1);
  } else if (s.torso === "Jacket") {
    // Open at the front, over a shirt
    if (front) {
      poly(s.shirt, [12, 18], [20, 18], [18, 34], [14, 34]);
      box(shade(s.shirt, 0.75), 17, 20, 1, 13);
      for (const [a, b] of [[11, 13], [20, 18]]) poly(dark, [a, 18], [a + 1, 18], [b, 28], [b, 34], [a, 26]);
    } else if (side) box(s.shirt, 20, 19, 2, 14);
  } else if (s.torso === "Doublet") {
    if (front) {
      line(dark, 16, 20, 16, 32);
      line(light, 11, 20, 14, 31);
      line(dark, 21, 20, 18, 31);
    }
    poly(shade(main, 0.6), [left, 32], [left + wide, 32], [left + wide / 2, 36]);
  } else if (s.torso === "Midriff") {
    box(skin, left, 26, wide, 5);
    box(skinDark, left + wide - 3, 26, 3, 5);
    if (front) box(skinDark, 16, 28, 1, 1);
    box(dark, left, 25, wide, 1);
    box(light, left + 2, 20, 4, 1);
    if (front) box(dark, 16, 19, 1, 6), box("#a3201c", 15, 22, 2, 2);
    box(dark, left, 31, wide, 2);
    if (side) box(trim, 19, 32, 3, 8);
    else {
      box(trim, 12, 32, 8, 9);
      box(shade(trim, 0.75), 18, 32, 2, 9);
    }
  } else if (s.torso === "Scaled") {
    // Rows of scales, each between those above, and a belt
    for (const [row, y] of [20, 24, 28].entries()) for (let x = left + (row % 2 ? 3 : 1); x < left + wide - 3; x += 4) drawScale(shade(s.scale, x > left + wide - 6 ? 0.75 : 1), x, y);
    box(trim, left, 32, wide, 2);
    box(shade(trim, 0.7), left + wide - 3, 32, 3, 2);
  } else if (s.torso === "Ghostly") {
    // A darker panel down the front and back, and a sash
    if (side) box(trim, 18, 19, 3, 16);
    else {
      box(trim, 11, 18, 10, 17);
      box(shade(trim, 0.75), 19, 19, 2, 16);
      box(shade(trim, 1.2), 11, 19, 1, 15);
    }
    if (front) poly(shade(trim, 0.6), [12, 18], [20, 18], [16, 21]);
    box(shade(trim, 0.72), left, 30, wide, 3);
    box(shade(trim, 1.15), left, 30, wide, 1);
  } else if (s.torso === "Ahrim") {
    // Scales all the way down, over the sash as well
    for (let y = 21, row = 0; y < 34; y += 3, row++) for (let x = left + (row % 2 ? 3 : 1); x < left + wide - 3; x += 4) poly(shade(trim, x > left + wide - 6 ? 0.7 : 1), [x, y + 2], [x + 1.5, y - 1], [x + 3, y + 2]);
    box(dark, left, 33, wide, 1);
  } else if (["Dharok", "Guthan", "Torag"].includes(s.torso)) {
    // A breastplate over plates that overlap
    round(light, left + 1, 19, wide - 4, 8, 2);
    round(main, left + 2, 20, wide - 5, 7, 2);
    line(dark, left, 27, left + wide / 2, 25), line(dark, left + wide / 2, 25, left + wide, 27);
    line(dark, left + 1, 31, left + wide - 1, 31);
    if (s.torso === "Guthan") {
      for (const x of side ? [14, 18] : back ? [] : [10, 13, 18, 21]) box(trim, x, 21, 1, 2);
      box(trim, left, 33, wide, 2), box(shade(trim, 0.7), left + wide - 3, 33, 3, 2);
    } else box("#4a3020", left, 33, wide, 2);
    if (s.torso === "Dharok" && front) poly(trim, [14, 29], [16, 26], [18, 29]), poly(trim, [14, 30], [18, 30], [16, 33]);
    if (s.torso === "Dharok" && side) poly(trim, [19, 29], [21, 26], [22, 29]);
    if (s.torso === "Torag") for (const way of side ? [1] : [-1, 1]) poly(trim, ...[[4, 33], [4, 30], [7, 30], [10, 26], [10, 31], [8, 33]].map(([x, y]) => [16 + way * (side ? x - 3 : x), y]));
  } else if (s.torso === "Crystal") {
    // Plates that cross on the chest, round a diamond, with a collar above and points round the hips
    const [plateDark, plateLight] = [shade(trim, 0.75), shade(trim, 1.15)];
    if (side) {
      poly(trim, [10, 18], [9, 15], [17, 17], [22, 21], [22, 24], [16, 20]), line(plateLight, 12, 18, 18, 20);
      box(trim, 20, 24, 1, 5), box(trim, 21, 29, 1, 1), line(trim, 21, 30, 15, 32, 1.5);
    } else {
      for (const way of [-1, 1]) {
        const at = (...points) => points.map(([x, y]) => [16 + way * x, y]);
        poly(way < 0 ? trim : shade(trim, 0.9), ...at([3, 18], [8, 14], [8, 19], [0, 24], [0, 21]));
        line(plateLight, ...at([7, 17])[0], ...at([2, 21.5])[0]);
        line(way < 0 ? trim : plateDark, ...at([0.5, 23])[0], ...at([3.5, 26])[0], 1.2), line(way < 0 ? trim : plateDark, ...at([3.5, 27])[0], ...at([0.5, 30])[0], 1.2);
        line(way < 0 ? trim : plateDark, ...at([0.5, 30])[0], ...at([7, 32])[0], 1.6);
      }
      poly(main, [16, 24], [18.5, 26.5], [16, 29], [13.5, 26.5]);
    }
    const [a, b, mid] = [left, left + wide, left + wide / 2];
    poly(trim, [a, 32], [b, 32], [b + 1.5, 39], [b - 3, 35], [mid + 1, 34], [mid - 1, 34], [a + 3, 35], [a - 1.5, 39]);
    poly(plateDark, [b - 3, 32], [b, 32], [b + 1.5, 39], [b - 3, 35]), line(plateLight, a + 1, 33, b - 5, 33);
  } else if (s.torso === "Karil") {
    // Hard leather, with studs like thorns
    if (front) round(shade(main, 0.8), 12, 26, 8, 8, 3);
    for (const [x, y] of side ? [[13, 22], [18, 26], [14, 30]] : back ? [[11, 23], [20, 23], [15, 28]] : [[10, 21], [20, 21], [15, 24], [9, 27], [21, 27], [10, 31], [20, 31]]) poly(trim, [x, y], [x + 2.5, y + 0.5], [x + 0.5, y + 2.5]);
    box(s.belt, left, 32, wide, 2);
  } else if (s.torso === "Verac") {
    // Bare, but for the straps that hold the plate on
    round(skin, left, 18, wide, 14, 2);
    box(skinDark, left + wide - 3, 20, 3, 11);
    if (front) box(skinDark, 11, 24, 4, 1), box(skinDark, 17, 24, 4, 1), box(skinDark, 16, 25, 1, 6);
    if (side) line(main, 12, 19, 21, 27, 2);
    else {
      const x = (n) => (back ? 32 - n : n);
      line(main, x(23), 19, x(9), 24, 2), line(main, x(23), 20, x(13), 31, 2);
    }
    box(dark, left, 31, wide, 3);
  } else if (s.torso === "Druid") {
    // Gathered at the waist, with a flap in front and two cords
    box(dark, left, 31, wide, 2);
    box(light, left + 2, 30, wide - 6, 1);
    if (side) {
      box(trim, 18, 33, 4, 6);
      box(s.cord, 17, 33, 1, 6), box(shade(s.cord, 1.15), 16, 38, 2, 2);
    } else {
      box(trim, 12, 33, 8, 7);
      box(shade(trim, 0.75), 18, 33, 2, 7);
      if (front) for (const x of [10, 21]) box(s.cord, x, 33, 1, 6), box(shade(s.cord, 1.15), x - (x > 16 ? 0 : 1), 38, 2, 2);
    }
  } else if (s.torso === "Void") {
    // Black over the chest, down to a pale edge that rises in the middle, and two long cords
    if (side) {
      poly(s.chest, [left, 18], [left + wide, 18], [left + wide, 24], [left, 26]);
      line(trim, left, 26, left + wide, 24, 1.5);
      line(s.cord, 19, 32, 20, 40), box(shade(s.cord, 1.2), 19, 40, 2, 2);
    } else {
      poly(s.chest, [left, 18], [left + wide, 18], [left + wide, 27], [16, 25], [left, 27]);
      line(trim, left, 27, 16, 25, 1.5), line(trim, 16, 25, left + wide, 27, 1.5);
      if (front) {
        drawVoidSign(tools, shade(trim, 1.25), 16, 21.5);
        for (const way of [-1, 1]) line(s.cord, 15.5 + way * 2, 32, 15.5 + way * 4, 40), box(shade(s.cord, 1.2), 15 + way * 4, 40, 2, 2);
      }
    }
    box(dark, left, 31, wide, 1);
  } else if (s.torso === "Mystic") {
    // White lapels that meet at the waist
    if (side) poly(trim, [18, 18], [22, 18], [22, 24], [20, 31]);
    else if (front) {
      poly(trim, [10, 18], [22, 18], [18, 31], [14, 31]);
      poly(shade(trim, 0.8), [20, 18], [22, 18], [18, 31], [17, 31]);
      poly(main, [14, 18], [18, 18], [16, 27]);
    } else poly(trim, [10, 18], [22, 18], [16, 23]);
    box(dark, left, 31, wide, 2);
  } else if (s.torso === "Bandos") {
    // Bare above the plate but for two straps, with cloth and flaps below it
    round(skin, left, 18, wide, 8, 2);
    box(skinDark, left + wide - 3, 20, 3, 4);
    if (side) line(main, 13, 18, 18, 23, 2);
    else for (const way of [-1, 1]) line(main, 16 + way * 6, 18, 16 + way * 3, 23, 2), box("#8a6a14", 15.5 + way * 3.5, 21, 1, 2);
    box(s.edge, left, 23, wide, 2);
    box(shade(s.edge, 0.7), left + wide - 3, 23, 3, 2);
    if (front) drawIcon(tools, BANDOS_SIGN, trim, 12, 25);
    poly(s.flap, [left, 32], [left + wide, 32], [left + wide + 1, 41], [left + wide - 4, 38], [left + 4, 38], [left - 1, 41]);
    poly(shade(s.flap, 0.68), [left + wide - 3, 32], [left + wide, 32], [left + wide + 1, 41], [left + wide - 4, 38]);
    if (side) box(trim, 19, 33, 3, 8), box(shade(trim, 0.75), 19, 33, 1, 8);
    else if (front) {
      poly(shade(trim, 0.75), [12, 33], [20, 33], [21, 42], [11, 42]);
      poly(trim, [13, 33], [19, 33], [20, 41], [12, 41]);
    } else line(shade(s.flap, 0.68), 16, 34, 16, 37);
    box(s.edge, left, 32, wide, 2);
  } else if (s.torso === "Tabard") {
    // A cloth over the head, hanging down in front and behind
    const cloth = (x, w) => {
      box(trim, x, 18, w, 20);
      box(shade(trim, 0.75), x + w - 1, 18, 1, 20);
      box(shade(trim, 0.6), x, 37, w, 1);
    };
    if (side) cloth(10, 3), cloth(19, 3);
    else {
      cloth(11, 10);
      poly(main, [16, 20], [20, 24.5], [16, 29], [12, 24.5]);
      poly(shade(main, 1.3), [16, 22], [18, 24.5], [16, 27], [14, 24.5]);
    }
    box("#54351a", left, 31, wide, 2);
    box("#7a4f28", left, 31, wide, 1);
  }

  if (s.belt) {
    box(s.belt, left, 30, wide, 2);
    box(shade(s.belt, 0.7), left, 31, wide, 1);
  }

  shift(-lean, -bob);
  if (cape && side) solidly(drawCape);
  if (s.amulet) {
    const { chain, main: metal, gem, drop } = s.amulet;
    const drawAmulet = () => {
      if (back) return box(chain, 11, 18 + bob, 10, 1);
      if (side) {
        line(chain, 17 + lean, 18 + bob, 21 + lean, 22 + bob);
        box(metal, 21 + lean, 22 + bob, 2, drop ? 6 : 4);
        return box(gem, 22 + lean, (drop ? 22 : 23) + bob, 1, 2);
      }
      line(chain, 11, 18 + bob, 14, 22 + bob), line(chain, 20, 18 + bob, 17, 22 + bob);
      if (drop) {
        // A long black stone under a red one
        box(metal, 14, 21 + bob, 4, 7), box(metal, 15, 28 + bob, 2, 1);
        box(gem, 14, 21 + bob, 4, 2), box(shade(gem, 1.5), 14, 21 + bob, 2, 1);
        return box(chain, 14, 24 + bob, 1, 3);
      }
      box(metal, 13, 22 + bob, 6, 4), box(metal, 14, 21 + bob, 4, 6);
      box(shade(metal, 0.7), 18, 23 + bob, 1, 3), box(shade(metal, 0.7), 15, 26 + bob, 3, 1);
      box(gem, 14, 22 + bob, 4, 3), box(gem, 15, 25 + bob, 2, 1);
      box(shade(gem, 1.5), 14, 22 + bob, 1, 1);
    };
    if (veil) held.push(drawAmulet);
    else drawAmulet();
  }
  const nearArms = () => {
    for (const i of [0, 1]) if (!armBehind(i)) drawArm(i);
  };
  if (!pose.over || !front) nearArms();
  layVeil();
  if (cape && back) drawCape();
  if (cape?.pack && front) {
    // Its straps, down the chest
    for (const x of [11, 19]) box(cape.trim, x, 18 + bob, 2, 9), box(cape.collar, x, 24 + bob, 2, 2);
  } else if (cape?.quiver && front) {
    // Its strap, across the chest
    line(cape.trim, 22, 19 + bob, 9, 32 + bob, 2), box(cape.collar, 15, 25 + bob, 2, 2);
  } else if (cape && front) {
    box(cape.collar ?? cape.trim, 9, 18 + bob, 14, 2); // The collar
    box(shade(cape.collar ?? cape.trim, 0.65), 9, 20 + bob, 14, 1);
  }
  if (s.ruff) {
    round(s.ruff, side ? 9 : 8, 16 + bob, side ? 14 : 16, 5, 2);
    for (let x = side ? 11 : 10; x < 23; x += 3) box(shade(s.ruff, 0.78), x, 18 + bob, 1, 3);
  }
  if (s.collar) {
    // Stands up off the shoulders in two points
    const wing = (way) => {
      const at = (points) => points.map(([x, y]) => [16 + way * x, y + bob]);
      poly(s.collar.main, ...at([[1, 23], [8, 21], [side ? 11 : 14, 13], [6, 16], [1, 18]]));
      poly(s.collar.light, ...at([[2, 19], [7, 18], [side ? 9 : 11, 15], [6, 17]]));
    };
    wing(-1), wing(1);
  }
  const [nodX, nodY] = (still && pose.head) || [0, 0];
  shift(lean * 2 + Math.round(nodX), bob + Math.round(nodY));

  // ----- Head -----
  box(skinDark, 13, 16, 6, 3);
  if (!side) for (const x of [7, 23]) round(skinDark, x, 10, 2, 4, 0);
  round(skin, 9, 4, 14, 14, 3);
  box(skinDark, 20, 7, 3, 8);
  box(skinDark, 12, 17, 8, 1);
  box(skinLight, 11, 7, 2, 5);
  if (side) box(skin, 23, 11, 1, 3); // Nose

  // Hair
  const [hairDark, hairLight] = [shade(hair, 0.7), shade(hair, 1.3)];
  const style = s.hairStyle;
  if (style === "Tuft") {
    // Shaven, but for a tail that stands straight up
    poly(hair, [14, 3], [13, -4], [15, -7], [19, -6], [20, -2], [18, 3]);
    line(hairDark, 17, -5, 17, 1);
    box("#a81f1c", 13, 1, 6, 3);
  } else if (style === "Mohawk") {
    if (side) {
      poly(hair, [22, 6], [23, 0], [19, -4], [13, -4], [8, 0], [6, 7], [8, 13], [10, 9], [12, 5]);
      for (const [x, y] of [[19, -2], [15, -2], [11, 0]]) line(hairDark, x, y, x - 1, y + 5);
    } else {
      round(hair, 13, -4, 6, back ? 20 : 11, 2);
      box(hairLight, 14, -2, 1, back ? 15 : 6);
      box(hairDark, 17, -2, 1, back ? 15 : 6);
    }
  } else if (style !== "Bald") {
    const long = style === "Long";
    if (style === "Ponytail") {
      // Swings out behind as you go
      const out = still ? 0 : running ? 3 : 1;
      if (side) {
        poly(hair, [9, 5], [9, 10], [7 - out, 16], [5 - out * 2, 22 - out], [2 - out, 17], [3, 9]);
        line(hairDark, 7, 9, 5 - out, 17 - out);
      }
    }
    if (back) {
      round(hair, 8, 3, 16, long ? 21 : 13, 3);
      for (const x of [11, 15, 19]) box(hairDark, x, 6, 1, long ? 16 : 9);
    } else if (side) {
      round(hair, 8, 3, 15, 5, 2);
      if (long) round(hair, 7, 6, 7, 17, 2), box(hairDark, 10, 9, 1, 12);
      else poly(hair, [8, 5], [14, 5], [14, 10], [12, 15], [9, 15], [8, 13]);
      if (style === "Curtains") poly(hair, [13, 6], [20, 6], [17, 9], [16, 14], [13, 15]);
    } else if (style === "Curtains") {
      // Parted in the middle and hanging down each side
      round(hair, 8, 3, 16, 4, 2);
      poly(hair, [16, 4], [15, 7], [11, 10], [11, 15], [7, 15], [7, 7], [9, 4]);
      poly(hair, [16, 4], [17, 7], [21, 10], [21, 15], [25, 15], [25, 7], [23, 4]);
      box(hairDark, 16, 3, 1, 3);
    } else {
      round(hair, 8, 3, 16, 5, 2);
      box(hair, 8, 6, 2, 5);
      box(hair, 22, 6, 2, 5);
      if (long) round(hair, 6, 7, 4, 16, 1), round(hair, 22, 7, 4, 16, 1), box(hairDark, 24, 9, 1, 13);
      for (const x of [10, 14, 18]) box(hair, x, 7, 3, 1 + (x % 4 ? 1 : 0));
    }
    if (side) {
      // The ear
      round(skin, 13, 10, 3, 4, 0);
      box(skinDark, 14, 11, 1, 2);
    }
    box(hairLight, 11, 4, 5, 1);
    if (style === "Spiky") {
      poly(hair, [8, 7], [6, 0], [10, 2], [11, -4], [15, 1], [18, -4], [20, 2], [25, -1], [23, 7]);
      for (const x of [11, 17]) line(hairLight, x, -1, x + 1, 2);
      if (back) for (const x of [10, 15, 20]) box(hairDark, x, 4, 1, 9);
    }
    if (style === "Ponytail") {
      if (side) round("#c0392b", 7, 6, 3, 4, 0);
      else if (back) {
        const swing = still ? 0 : Math.round(Math.sin(step * 2 * Math.PI) * 2);
        poly(hair, [13, 9], [19, 9], [20 + swing, 20], [16 + swing, 27], [13 + swing, 21]);
        line(hairDark, 16, 12, 16 + swing, 23);
        box("#c0392b", 13, 9, 6, 2);
      }
    }
    if (style === "Topknot") {
      oval(hair, 12, -4, 8, 7);
      box("#c0392b", 13, 2, 6, 2);
      box(hairLight, 14, -3, 2, 1);
    }
    if (style === "Big") {
      if (back) round(hair, 5, -2, 22, 21, 5);
      else {
        round(hair, 6, -2, side ? 18 : 20, 9, 3);
        round(hair, 4, 2, side ? 10 : 5, 15, 2);
        if (!side) round(hair, 23, 2, 5, 15, 2);
      }
      for (const [x, y] of [[9, 0], [15, -1], [19, 1], [6, 7], [7, 12]]) box(hairLight, x, y, 2, 1);
      for (const [x, y] of side ? [[12, 2], [10, 9]] : [[12, 2], [24, 5], [25, 11]]) box(hairDark, x, y, 2, 1);
    }
  }

  // Face
  if (!back) {
    const eye = (x) => {
      if (s.eyes) {
        box(shade(skin, 0.6), x, 9, 3, 4);
        box(s.eyes, x, 10, 3, 2);
        return;
      }
      box("#ffffff", x, 10, 3, 3);
      const iris = s.iris ?? DARK_EYES;
      box(iris, x + 1, 10, 2, 3);
      box(shade(iris, 0.5), x + 1, 10, 2, 1); // In the shade of the eyelid
      box(shade(hair, 0.8), x, 8, 3, 1);
    };
    if (side) eye(19);
    else [11, 18].forEach(eye);
    if (front) box(skinDark, 15, 12, 2, 2);
    if (s.paint) {
      if (front) poly(s.paint, [14, 5], [18, 5], [16, 9]);
      for (const x of side ? [18] : [10, 19]) box(s.paint, x, 13, 3, 1), box(s.paint, x + 1, 14, 1, 1);
    }
    box(shade(skin, 0.6), side ? 19 : 14, 15, side ? 3 : 4, 1);
    if (s.jaw === "Stubble") {
      for (let x = side ? 15 : 10; x < 22; x += 2) for (const y of [14, 16]) box(shade(skin, 0.62), x + (y === 16 ? 1 : 0), y, 1, 1);
    } else if (s.jaw === "Moustache") {
      box(hair, side ? 18 : 12, 14, side ? 5 : 8, 1);
      if (side) box(hair, 17, 15, 2, 1);
      else for (const x of [11, 19]) box(hair, x, 15, 2, 1);
    } else if (s.jaw === "Goatee") {
      round(hair, side ? 18 : 14, 16, 4, 4, 1);
    } else if (s.jaw === "Short beard" || s.jaw === "Long beard") {
      const x = side ? 14 : 9;
      const w = side ? 9 : 14;
      if (s.jaw === "Long beard") {
        poly(hair, [x, 16], [x + w, 16], [side ? 21 : 18, 27], [side ? 18 : 14, 27]);
        for (const dx of [0, 3]) box(hairDark, (side ? 17 : 14) + dx, 18, 1, 6);
      }
      round(hair, x, 13, w, 6, 2);
      box(hairLight, x + 2, 14, 3, 1);
      box(shade(skin, 0.6), side ? 19 : 14, 15, side ? 3 : 4, 1);
    }
  }
  if (!back && (s.glasses || s.monocle)) {
    const xs = side ? [18] : s.glasses ? [10, 17] : [17];
    for (const x of xs) {
      box(s.glasses ? "#55565c" : "#6b4a1c", x, 9, 5, 5);
      box("#d5dfe0", x + 1, 10, 3, 3);
      box("#2a1c12", x + 2, 11, 1, 1);
    }
    if (s.glasses) box("#55565c", side ? 10 : 15, 11, side ? 8 : 2, 1);
    else line("#3a2a1a", side ? 19 : 21, 14, side ? 17 : 22, 19);
  }
  drawHat(tools, s, dir);
  if (pose.over && front) {
    shift(-Math.round(nodX), -bob - Math.round(nodY));
    if (veil) on = veil;
    nearArms();
    layVeil();
    shift(Math.round(nodX), bob + Math.round(nodY));
  }
  shift(-Math.round(nodX), -bob - Math.round(nodY));
  weaponInFront();
  c.restore();
  outline(canvas);
}

// A picture of someone in an outfit, drawn the first time it is needed. gone
// is how many tiles they have walked, or null when standing still, so that
// their feet keep pace with the ground.
const sprites = new Map();
const STRIDE = { walk: 1.25, run: 2 }; // Tiles in a full stride
// What the Void Knights wear on the chest: a bent stroke with its ends hooked back
function drawVoidSign({ line }, color, x, y) {
  const bends = [[-2, 2], [-4, 0], [-2, -2], [2, 2], [4, 0], [2, -2]];
  bends.slice(1).forEach(([a, b], i) => line(color, x + bends[i][0], y + bends[i][1], x + a, y + b, 1.4));
}
// The Void cape, like the voids that Ocellus calls up: a jagged tear with a violet
// edge, and stars in the dark of it. They stay put as it moves, as if seen through
// it. blown: how far it swings, to the side from behind and backwards from the side.
function drawVoidCape({ poly, box }, x, y, blown = 0, side = false) {
  const shape = side
    ? [[12, 18], [15, 19], [13, 42], [10.5, 37.5], [8, 45], [6.5, 38], [2.5, 41.5], [4.5, 34], [2.5, 30], [8, 25]]
    : [[9, 18], [23, 18], [26, 24], [25, 27.5], [29.5, 32.5], [27, 35], [30, 42.5], [25, 38.5], [22, 45.5], [18.5, 39], [15, 44], [12, 38.5], [8, 45], [7, 38], [2, 41], [5, 34.5], [2.5, 31], [6.5, 27.5], [6, 24]];
  const [cx, cy] = side ? [9.5, 31] : [16, 30];
  // The lower down, the more it swings.
  const at = ([a, b]) => [x + a + (side ? -blown * Math.max(0, (13 - a) / 9) : blown * Math.max(0, (b - 24) / 14)), y + b];
  const layer = (color, across, down) => poly(color, ...shape.map(([a, b]) => at([cx + (a - cx) * across, cy + (b - cy) * down])));
  layer("#7a18c4", 1, 1);
  layer("#c04bff", 0.93, 0.97);
  layer("#07040f", side ? 0.7 : 0.82, 0.9);
  // Splinters of light cutting into it
  const cuts = side ? [[[4, 31], [9, 31.5], [5, 33]]] : [[[4, 31], [11, 30], [7, 32.5]], [[27, 34.5], [20.5, 35.5], [26, 36.5]], [[24.5, 24], [20.5, 26], [24.5, 26.5]]];
  for (const cut of cuts) poly("#c04bff", ...cut.map(at));
  const stars = side ? [[11, 24], [9, 28], [11, 34], [8, 36]] : [[12, 21], [19, 22], [15, 25], [10, 27], [21, 29], [16, 31], [12, 34], [19, 33], [9, 37], [15, 37], [23, 39], [21, 38]];
  stars.forEach(([a, b], i) => box(i % 4 === 1 ? "#6fe0ff" : i % 4 === 3 ? "#c99bff" : "#ffffff", x + a, y + b, 1, 1));
  if (!side) for (const [a, b] of [[15, 25], [19, 33]]) box("#7d6aa8", x + a - 1, y + b, 3, 1), box("#7d6aa8", x + a, y + b - 1, 1, 3), box("#ffffff", x + a, y + b, 1, 1);
}
// Lava in the cracks between plates of black rock, a pattern that repeats as it runs down the infernal cape. Worked out
// once, in quarters of a pixel down, so that it moves smoothly: 0 for rock, then its glowing edge, lava, and bright lava.
const LAVA = { left: -8, wide: 48, high: 27, fine: 4, speed: 2, colors: ["#1b191a", "#7d2216", "#d9820f", "#f2b01c"] }; // speed: pixels a second
let lavaPattern = null;
function lavaAt(x, y, moved = 0) {
  const { left, wide, high, fine } = LAVA;
  if (!lavaPattern) {
    const middles = [];
    for (let row = -2; row < 8; row++) {
      const same = (row + 6) % 6; // The rows that come round again are the same.
      for (let n = -5; n < 6; n++) middles.push([16 + n * 6.4 + (same % 2 ? 3.2 : 0) + Math.sin(same * 5.1 + n * 9.7) * 1.3, row * 4.5 + Math.sin(same * 7.3 + n * 3.9) * 1.1]);
    }
    lavaPattern = new Uint8Array(wide * high * fine);
    for (let i = 0; i < lavaPattern.length; i++) {
      const [a, b] = [left + (i % wide) + 0.5, Math.floor(i / wide) / fine];
      const [near, next] = middles.map(([p, q]) => Math.hypot(a - p, b - q)).sort((p, q) => p - q);
      const gap = next - near;
      lavaPattern[i] = gap >= 1.9 ? 0 : gap >= 0.95 ? 1 : (Math.floor(a) + Math.floor(b)) % 3 ? 2 : 3;
    }
  }
  const rows = high * fine;
  return lavaPattern[(((y * fine - moved) % rows) + rows) % rows * wide + Math.max(0, Math.min(wide - 1, x - left))];
}
// Covers a cape with it between two heights. across: how far left and right it goes at each height. down: how far it
// has moved. For something that will flow, each pixel is only marked with its place, and flowLava colours it in.
function drawLava({ box }, top, low, across, down = null) {
  const hex = (n) => n.toString(16).padStart(2, "0");
  for (let y = top; y <= low; y++) {
    const [from, to] = across(y).map(Math.round);
    for (let x = from; x < to; x++) box(down === null ? LAVA.colors[lavaAt(x, y)] : "#03" + hex(x + 64) + hex(y), x, y + (down ?? 0), 1, 1);
  }
}
const lavaStill = matchMedia("(prefers-reduced-motion: reduce)");
// Finds those marks in a new picture of someone
function findLava(canvas) {
  const image = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
  const { data } = image;
  const spots = [];
  for (let i = 0; i < data.length; i += 4) if (data[i] === 3 && data[i + 3] === 255 && data[i + 1] >= 40 && data[i + 1] <= 104 && data[i + 2] >= 19 && data[i + 2] <= 38) spots.push([i, data[i + 1] - 64, data[i + 2]]);
  if (spots.length) canvas.lava = { image, spots, moved: null };
}
// Moves it on to where it is now
function flowLava(canvas) {
  const { lava } = canvas;
  if (!lava) return canvas;
  const moved = lavaStill.matches ? 0 : Math.floor((performance.now() / 1000) * LAVA.speed * LAVA.fine) % (LAVA.high * LAVA.fine);
  if (moved === lava.moved) return canvas;
  lava.moved = moved;
  const colors = LAVA.colors.map((color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)));
  for (const [i, x, y] of lava.spots) lava.image.data.set(colors[lavaAt(x, y, moved)], i);
  canvas.getContext("2d").putImageData(lava.image, 0, 0);
  return canvas;
}
// Its torn points glow too.
function drawLavaHem({ poly }, xs, y) {
  for (const x of xs) poly("#e8861a", [x - 1.5, y - 4], [x + 1.5, y - 4], [x, y - 0.5]);
}

// Dizana's quiver, from the middle of its mouth to the middle of its foot. half: half as wide as it is.
function drawQuiver({ poly, line }, [x, y], [x2, y2], half) {
  const long = Math.hypot(x2 - x, y2 - y);
  const [dx, dy] = [(x2 - x) / long, (y2 - y) / long];
  // along: from the mouth. across: to its left, seen from the mouth
  const at = (along, across) => [x + dx * along * long - dy * across * half, y + dy * along * long + dx * across * half];
  for (const [across, out] of [[-0.6, 0.38], [0, 0.48], [0.6, 0.4]]) {
    line("#8a5a3a", ...at(0.05, across), ...at(-out, across * 1.25), 1);
    poly("#e0a830", at(-out + 0.16, across * 1.2 - 0.3), at(-out - 0.04, across * 1.25 - 0.4), at(-out - 0.04, across * 1.25 + 0.4), at(-out + 0.16, across * 1.2 + 0.3));
  }
  poly("#5a3a30", at(0, -1), at(0, 1), at(0.9, 0.95), at(1, 0.6), at(1, -0.6), at(0.9, -0.95));
  poly("#2f6885", at(0.14, -0.68), at(0.14, 0.68), at(0.9, 0.65), at(0.9, -0.65));
  poly("#234f66", at(0.14, -0.68), at(0.14, -0.25), at(0.9, -0.25), at(0.9, -0.65));
  line("#93634c", ...at(0.02, -0.85), ...at(0.02, 0.85), 1.4);
  poly("#c9981c", at(0.86, -1), at(0.86, 1), at(1, 0.8), at(1.05, 0), at(1, -0.8));
  // A pink sun with a gold middle
  const [a, b] = at(0.47, 0);
  const r = half * 0.85;
  for (const turn of [0, Math.PI / 4]) poly("#dc6a60", ...[0, 1, 2, 3, 4, 5, 6, 7].map((n) => [a + Math.cos(turn + (n * Math.PI) / 4) * r * (n % 2 ? 0.4 : 1), b + Math.sin(turn + (n * Math.PI) / 4) * r * (n % 2 ? 0.4 : 1)]));
  poly("#f4bd22", [a - r * 0.4, b], [a, b - r * 0.4], [a + r * 0.4, b], [a, b + r * 0.4]);
}
// Ava's assembler from behind, or from the side: a steel pack with cloth spilling
// out, a beaked pocket and a claw on a stick. size: of its 26 by 28. way: -1 to mirror it.
const PACK_COLOR = "#86b0c4"; // As in game.py
function drawPack({ poly, line }, x, y, size, color = PACK_COLOR, way = 1, side = false) {
  const at = ([a, b]) => [x + a * size * way, y + b * size];
  const shape = (color, ...points) => poly(color, ...points.map(at));
  const stick = (color, thick, ...points) => points.slice(1).forEach((to, i) => line(color, ...at(points[i]), ...at(to), thick * size));
  const claw = (...points) => (stick("#4a2e0e", 2.8, ...points), stick("#8a5a20", 1.2, ...points));
  shape("#8d8c82", [side ? 7 : 4, 1], [16, -2], [14, 6], [side ? 7 : 4, 6]);
  shape(shade(color, 1.15), [11, 3], [18, 0], [18, 7], [10, 7]);
  if (side) {
    claw([12, 8], [12, -3], [8, -8]), claw([12, -3], [16, -7], [19, -4]);
    shape(shade(color, 0.85), [6, 6], [18, 5], [18, 26], [7, 26], [4, 16]);
    shape(shade(color, 1.1), [7, 7], [11, 7], [10, 25], [8, 25], [5, 16]);
    shape(shade(color, 0.6), [6, 22], [18, 22], [18, 26], [7, 26]);
    shape("#d5d8cc", [4, 6], [8, 3.5], [18, 3], [18, 7], [6, 9]);
    shape("#a09f96", [6, 11], [3, 12], [0, 16], [3, 22], [6, 23]);
    shape("#d8281c", [5, 10], [2, 11.5], [2.5, 14], [6, 14]);
    return;
  }
  shape(color, [2, 8], [22, 7], [23, 16], [21, 26], [5, 26], [2.5, 17]);
  shape(shade(color, 0.78), [17, 7], [23, 5], [25.5, 15], [22.5, 26], [17, 26]);
  shape(shade(color, 1.25), [2, 8], [8, 8], [6, 12], [3, 15]);
  shape(shade(color, 0.65), [4, 22.5], [17, 22.5], [17, 26], [5, 26]);
  shape("#d5d8cc", [0, 6], [4, 4], [20, 3], [20, 6.5], [2, 9]);
  shape("#a09f96", [6, 11], [14, 10.5], [15.5, 16], [12, 23.5], [8.5, 23.5], [4.5, 16]);
  shape("#1c1718", [5.6, 15], [7.5, 12], [13.6, 11.6], [14.8, 15]);
  shape("#d8281c", [9.6, 11.4], [12, 10.4], [15, 13.6], [12, 15.4]);
  shape("#c4c2b6", [5, 15.4], [14.8, 15.4], [10.4, 22.4]);
  shape(shade(color, 0.6), [17.4, 18], [21.4, 18], [21, 24], [17, 24]);
  claw([19, 19], [20, 3], [16.4, -4]), claw([20, 3], [23.4, -2.4], [26.4, 1]);
}
function spriteOf(outfit, dir = "down", gone = null, running = false) {
  const n = gone === null ? null : Math.floor((gone / STRIDE[running ? "run" : "walk"]) * STEPS) % STEPS;
  const key = [outfit, dir, n, running && n !== null].join("|");
  if (!sprites.has(key)) {
    if (sprites.size > 2000) sprites.clear(); // Trying on outfits adds up.
    const canvas = newCanvas(32 + 2 * ROOM_LEFT, 48 + ROOM_TOP);
    drawBody(canvas, styleOf(outfit), dir, n === null ? null : n / STEPS, running);
    if (capeOf(outfit)?.lava) findLava(canvas);
    sprites.set(key, canvas);
  }
  return flowLava(sprites.get(key));
}

// The same for one picture of an emote
function poseSprite(outfit, name, frame, pose) {
  const key = [outfit, name, frame, pose.dir].join("|");
  if (!sprites.has(key)) {
    if (sprites.size > 2000) sprites.clear();
    const canvas = newCanvas(32 + 2 * ROOM_LEFT, 48 + ROOM_TOP + ROOM_BELOW);
    drawBody(canvas, styleOf(outfit), pose.dir ?? "down", null, false, pose);
    if (capeOf(outfit)?.lava) findLava(canvas);
    sprites.set(key, canvas);
  }
  return flowLava(sprites.get(key));
}

// Draws one so that the 32 by 48 person, without the room round them, has its
// top left at x, y. size is screen pixels to each of the picture's.
function drawPerson(c, sprite, x, y, size = 1) {
  c.drawImage(sprite, x - ROOM_LEFT * size, y - ROOM_TOP * size, sprite.width * size, sprite.height * size);
}

const colorOf = (outfit) =>
  outfit.base !== undefined ? colorOf(outfit.base) : Array.isArray(outfit) ? (LOOK[10].options[outfit[10]] ?? outfit[10]) : (OUTFITS[outfit] ?? BOTS[outfit - OUTFITS.length]).main;
