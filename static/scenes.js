"use strict";
// Dying, being fed to the dragon, winning, and the title screen.

// Someone dying, after Old School: the last hit empties their health bar, they
// sink to their knees, keel over and lie there, then the gravestone comes up.
// left and top are where the gravestone goes, in screen pixels. hit: what to
// show on them, if anything. Before t is 0 they are still standing.
const DEATH_LENGTH = 2.2;
function drawDeath(c, sprite, left, top, scale, t, hit = 99) {
  const between = (from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));
  const box = (color, x, y, w, h) => {
    c.fillStyle = color;
    c.fillRect(Math.round(left + x * scale), Math.round(top + y * scale), Math.ceil(w * scale), Math.ceil(h * scale));
  };
  const kneel = between(0.35, 0.65);
  const fall = between(0.75, 1.1) ** 2;
  const rise = between(1.7, 2.1);

  if (t < 1.7) {
    // The body, whose legs fold up under it as they kneel
    const legs = Math.round(kneel * 10) / 2;
    const flinch = t >= 0 && t < 0.3 ? (Math.floor(t * 20) % 2 ? 1 : -1) : 0;
    box("#0005", 3 - fall * 4, 21.5, 10 + fall * 10, 2);
    box("#0005", 4 - fall * 4, 21, 8 + fall * 10, 3);
    c.save();
    c.translate(left + (8 + flinch) * scale, top + 23 * scale);
    c.rotate((fall * Math.PI) / 2);
    // Turning about the feet, so shift back to end up lying across the tile
    c.translate(-fall * 5 * scale, fall * 8 * scale);
    const part = (from, tall, y) => c.drawImage(sprite, 0, ROOM_TOP + from * FINE, sprite.width, tall * FINE, (-sprite.width / 2 / FINE) * scale, y * scale, (sprite.width / FINE) * scale, tall * scale);
    part(-4, 22, legs - 27);
    part(18 + legs, 6 - legs, legs - 5);
    c.restore();
  } else {
    c.save();
    c.beginPath();
    c.rect(left, top, 16 * scale, 24 * scale);
    c.clip();
    c.drawImage(tallSprites.grave, left, top + Math.round((1 - rise) * 48) * (scale / 2), 16 * scale, 24 * scale);
    c.restore();
  }

  // The health bar, and the red hitsplat
  if (hit !== null && t < 1.2) {
    const health = 1 - between(0.05, 0.25);
    box("#000", -0.5, -4.5, 17, 3);
    box("#c0231a", 0, -4, 16, 2);
    box("#e0584c", 0, -4, 16, 0.5);
    if (health > 0) {
      box("#2fbf2f", 0, -4, 16 * health, 2);
      box("#7fe87f", 0, -4, 16 * health, 0.5);
    }
  }
  if (hit !== null && t >= 0 && t < 0.75) {
    const splat = [[6, 1], [4, 3], [5, 4], [3, 6], [2, 7], [3, 8], [2, 9], [4, 10], [3, 11], [5, 12], [6, 13]];
    splat.forEach(([inset], i) => box("#5a0d08", inset, 7 + i, 16 - inset * 2, 1));
    splat.slice(1, -1).forEach(([inset], i) => box(i < 3 ? "#dd3a2e" : "#c0231a", inset + 1, 8 + i, 14 - inset * 2, 1));
    c.fillStyle = "#fff";
    c.font = 8 * scale + "px RS, sans-serif";
    c.textAlign = "center";
    c.fillText(hit, left + 8 * scale, top + 15.5 * scale);
  }
}

// Sets a canvas up for a scene drawn in art pixels, about 300 or more to the
// screen's short side. Returns the tools and the size.
function stage(canvas, across) {
  const scale = Math.max(1, Math.round(Math.min(canvas.width, canvas.height) / across));
  const c = canvas.getContext("2d");
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.imageSmoothingEnabled = false;
  return { c, width: Math.ceil(canvas.width / scale), height: Math.ceil(canvas.height / scale), ...pen(c) };
}
// Whatever never moves is drawn once for each size, as there is a lot of it.
const backdrops = new Map();
function backdrop(c, name, width, height, draw) {
  const old = backdrops.get(name);
  if (old?.width !== width || old.height !== height) {
    const canvas = newCanvas(width, height);
    const own = canvas.getContext("2d");
    draw(pen(own), own);
    backdrops.set(name, canvas);
  }
  c.drawImage(backdrops.get(name), 0, 0);
}

function drawCave({ box, poly, oval, specks, line }, width, height, ground, lit) {
  const [wall, bump, shine, floor, edge, crack] = lit
    ? ["#3d2219", "#55301f", "#7a4a2e", "#6d4a35", "#9a6c4c", "#52341f"]
    : ["#1b1715", "#26201d", "#332b27", "#3a302a", "#51453c", "#2b231e"];
  box(wall, 0, 0, width, height);
  const random = numbers(5);
  for (let i = 0; i < 90; i++) {
    const [x, y, w] = [random(width), random(ground), 14 + random(26)];
    oval(bump, x, y, w, 8 + random(8));
    box(shine, x + w / 4, y + 1, w / 3, 1);
  }
  for (let x = -10; x < width; x += 13 + random(9)) {
    const [long, w] = [16 + random(34), 14 + random(12)];
    poly("#0e0b0a", [x, 0], [x + w, 0], [x + w / 2, long]);
    line(bump, x + w / 2 - 3, 2, x + w / 2, long - 8);
  }
  box("#0e0b0a", 0, 0, width, 8);
  box(floor, 0, ground, width, height);
  box(edge, 0, ground, width, 2);
  specks(crack, 0, ground + 4, width, height - ground, 160, 6, 7);
  specks(edge, 0, ground + 4, width, height - ground, 90, 8, 4);
  for (let i = 0; i < 9; i++) {
    const [x, y] = [random(width), ground + 14 + random(Math.max(1, height - ground - 20))];
    oval(crack, x, y + 2, 14, 7);
    oval(edge, x, y, 12, 6);
  }
}

// The ejection scene: Elvarg breathes fire on whoever was voted out, and
// leaves a pile of ash. t is in seconds.
const FIRE_FROM = 1.2;
const FIRE_UNTIL = 3;
function drawScene(canvas, sprite, t) {
  const { c, width, height, box, oval, poly, line } = stage(canvas, 300);
  const flicker = Math.floor(t * 12);
  const noise = (i) => ((Math.sin(i * 12.9 + flicker * 78.2) * 43758.5) % 1 + 1) % 1; // 0 to 1
  const fire = t >= FIRE_FROM && t < FIRE_UNTIL;
  const ground = Math.round(height * 0.72);
  const left = Math.max(0, Math.round(width / 2) - 144); // Of the dragon
  const victim = Math.min(width - 28, left + 244);
  backdrop(c, fire ? "lit cave" : "cave", width, height, (p) => drawCave(p, width, height, ground, fire));

  // She rears back, then lunges as it breathes.
  const lean = t < 0.5 ? 0 : t < FIRE_FROM ? -6 : fire ? 6 : 0;
  const breath = Math.floor(t * 2) % 2;
  const [darkest, dark, green, light, belly] = ["#143d1b", "#1f5a27", "#2f8a3a", "#5cbf5f", "#c9c46a"];
  const at = (points) => points.map(([x, y]) => [left + x, ground + y]);
  const shape = (color, ...points) => poly(color, ...at(points));
  const blob = (color, x, y, w, h) => oval(color, left + x, ground + y, w, h);
  const streak = (color, x0, y0, x1, y1, thick) => line(color, left + x0, ground + y0, left + x1, ground + y1, thick);
  oval("#00000050", left + 4, ground - 6, 122, 13);
  // Tail
  shape(dark, [34, -34], [8, -20], [-6, -6], [2, -8], [36, -10]);
  shape(green, [34, -34], [12, -20], [0, -9], [36, -18]);
  shape(darkest, [-14, -9], [-2, -14], [2, -4]);
  // Wings, the far one behind
  const flap = -breath * 3;
  shape(darkest, [58, -54], [70, -126 + flap], [92, -108 + flap], [86, -84], [76, -56]);
  shape(dark, [52, -48], [42, -122 + flap], [22, -104 + flap], [4, -78 + flap], [16, -74], [18, -58], [30, -62], [36, -46]);
  shape("#2a7333", [50, -50], [41, -112 + flap], [26, -98 + flap], [32, -64]);
  for (const [x, y] of [[4, -78], [18, -58], [36, -46]]) streak(light, 42, -120 + flap, x, y + (x < 10 ? flap : 0), 1);
  streak(light, 52, -48, 42, -122 + flap, 3);
  shape("#e9e1cf", [39, -120 + flap], [42, -130 + flap], [45, -120 + flap]);
  // Far legs, body, near legs
  for (const x of [38, 78]) shape(darkest, [x, -22], [x + 18, -22], [x + 14, 0], [x + 2, 0]);
  blob(dark, 22, -58, 78, 48);
  blob(green, 22, -58, 74, 42);
  blob(light, 34, -55, 40, 12);
  blob(belly, 54, -30, 42, 19);
  for (let i = 0; i < 6; i++) streak("#a39e4a", 60 + i * 6, -28, 58 + i * 6, -14);
  for (let i = 0; i < 26; i++) box(i % 3 ? dark : light, left + 30 + ((i * 17) % 56), ground - 48 + ((i * 11) % 22), 3, 1);
  for (const x of [26, 68]) {
    blob(dark, x, -30, 24, 26);
    blob(green, x + 1, -30, 19, 21);
    shape(green, [x + 4, -12], [x + 18, -12], [x + 22, 0], [x + 4, 0]);
    for (const claw of [6, 12, 18]) shape("#e9e1cf", [x + claw, -4], [x + claw + 5, -4], [x + claw + 4, 2]);
  }
  for (let i = 0; i < 6; i++) shape(darkest, [30 + i * 9, -52 - Math.sin(i / 1.8) * 6], [35 + i * 9, -66 - Math.sin(i / 1.8) * 6], [40 + i * 9, -52 - Math.sin(i / 1.8) * 6]);
  // Neck
  const necks = Array.from({ length: 13 }, (_, i) => [78 + i * 2.2 + (lean * i) / 12, -62 - i * 4]);
  for (const [x, y] of necks) blob(dark, x - 2, y, 23, 20);
  for (const [i, [x, y]] of necks.entries()) {
    blob(green, x, y, 18, 17);
    if (i % 3 === 1) shape(darkest, [x, y + 9], [x - 8, y + 3], [x + 3, y + 3]);
  }
  for (const [x, y] of necks) blob(belly, x + 12, y + 4, 7, 12);
  const glow = t > 0.5 && t < FIRE_UNTIL;
  if (glow) for (const [i, [x, y]] of necks.entries()) if (noise(i) > 0.3) blob(noise(i + 9) > 0.5 ? "#ffd23f" : "#ff7a2b", x + 13, y + 6, 5, 7);
  // Head
  const open = t > 0.9 && t < FIRE_UNTIL + 0.2 ? 11 : 0;
  const x = lean;
  shape("#cfc6ad", [96 + x, -114], [84 + x, -136], [90 + x, -134], [104 + x, -116]);
  shape("#f4f0e4", [102 + x, -116], [92 + x, -140], [98 + x, -137], [110 + x, -117]);
  shape(dark, [98 + x, -102 + open], [140 + x, -98 + open], [136 + x, -90 + open], [100 + x, -92 + open / 2]);
  if (open) {
    shape("#7d1b12", [106 + x, -104], [138 + x, -102], [137 + x, -96 + open], [104 + x, -96 + open / 2]);
    shape("#ff7a2b", [112 + x, -102], [132 + x, -101], [130 + x, -98 + open], [112 + x, -98 + open / 2]);
    for (const dx of [122, 129, 135]) shape("#f4f0e4", [dx + x, -97 + open], [dx + 4 + x, -97 + open], [dx + 2 + x, -102 + open]);
  }
  blob(green, 94 + x, -122, 30, 24);
  shape(green, [110 + x, -120], [136 + x, -112], [144 + x, -107], [142 + x, -101], [106 + x, -100]);
  shape(light, [104 + x, -121], [118 + x, -118], [138 + x, -110], [116 + x, -114]);
  for (const dx of [118, 126, 134, 140]) shape("#f4f0e4", [dx + x, -102], [dx + 4 + x, -102], [dx + 2 + x, -95]);
  shape(darkest, [108 + x, -117], [122 + x, -112], [120 + x, -109], [110 + x, -112]);
  blob(glow ? "#ff3030" : "#ffd23f", 112 + x, -114, 7, 5);
  box(OUTLINE, left + 115 + x, ground - 114, 2, 5);
  blob(OUTLINE, 138 + x, -109, 3, 3);

  // Her name at her feet, clear of the words at the top
  c.font = "16px RS, sans-serif";
  c.textAlign = "left";
  const [name, level] = ["Elvarg", " (level-83)"];
  const from = Math.max(4, left + 66 - c.measureText(name + level).width / 2);
  for (const [text, dx, color] of [[name, 0, "#ffff00"], [level, c.measureText(name).width, "#ff3030"]]) {
    c.fillStyle = "#000";
    c.fillText(text, from + dx + 1, ground + 25);
    c.fillStyle = color;
    c.fillText(text, from + dx, ground + 24);
  }

  // Whoever was voted out, shaking, then scorched, then ash
  if (t < FIRE_UNTIL) {
    const scorched = newCanvas(sprite.width, sprite.height);
    const s = scorched.getContext("2d");
    s.drawImage(sprite, 0, 0);
    if (t > FIRE_FROM + 0.4) {
      s.globalCompositeOperation = "source-atop";
      s.fillStyle = t > FIRE_FROM + 0.9 ? "#17110e" : "#17110e99";
      s.fillRect(0, 0, sprite.width, sprite.height);
    }
    const shake = t > 0.5 ? (flicker % 2 ? 1 : -1) : 0;
    oval("#00000050", victim - 14, ground - 2, 28, 7);
    drawPerson(c, scorched, victim - 16 + shake, ground - 43);
  } else {
    oval("#2a2523", victim - 20, ground - 4, 40, 11);
    poly("#4b4340", [victim - 15, ground + 2], [victim - 4, ground - 10], [victim + 4, ground - 9], [victim + 15, ground + 2]);
    poly("#6a605b", [victim - 9, ground - 2], [victim - 3, ground - 9], [victim + 2, ground - 8], [victim + 1, ground - 3]);
    line("#e9e1cf", victim - 13, ground - 1, victim + 1, ground - 5, 2); // Bones
    for (const [dx, dy] of [[-15, -3], [-14, 0], [1, -7], [2, -4]]) oval("#e9e1cf", victim + dx, ground + dy, 4, 4);
    oval("#e9e1cf", victim + 4, ground - 8, 10, 9);
    for (const dx of [6, 10]) box(OUTLINE, victim + dx, ground - 5, 2, 3);
    for (let i = 0; i < 10; i++) {
      const rise = ((t - FIRE_UNTIL) * 28 + i * 9) % 80;
      const size = 7 - rise / 16;
      oval(rise < 40 ? "#8a807a" : "#5f5751", victim - 6 + ((i * 7) % 16) + Math.sin(t * 2 + i) * 4, ground - 16 - rise, size, size);
    }
  }

  if (fire) {
    const from = [left + 142 + lean, ground - 96];
    const to = [victim + 8, ground - 20];
    const reach = Math.min(1, (t - FIRE_FROM) / 0.3);
    for (let i = 0; i < 260; i++) {
      const along = (i / 260) * reach;
      const spread = 4 + along * 30;
      const size = 3 + Math.floor(along * 11 + noise(i + 500) * 4);
      const off = (noise(i) - 0.5) * 2;
      const color = Math.abs(off) < 0.25 ? "#fff6c8" : Math.abs(off) < 0.5 ? "#ffd23f" : Math.abs(off) < 0.78 ? "#ff8a2b" : "#d93a14";
      oval(color, from[0] + (to[0] - from[0]) * along - size / 2, from[1] + (to[1] - from[1]) * along + off * spread - size / 2, size, size);
    }
    for (let i = 0; i < 24; i++) box("#ffd23f", victim - 50 + noise(i + 900) * 100, ground - noise(i + 950) * 100, 1, 2);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
}

function drawStars({ box }, width, high, count, t, dim, seed) {
  const random = numbers(seed);
  for (let i = 0; i < count; i++) {
    const [x, y, big] = [random(width), random(high), !random(5)];
    const twinkle = Math.sin(t * 2.5 + i * 1.7) > 0.7;
    box(twinkle ? "#ffffff" : dim, x, y, 1, 1);
    if (big && twinkle) box("#ffffff80", x - 1, y, 3, 1), box("#ffffff80", x, y - 1, 1, 3);
  }
}

function drawMeadow({ box, line, specks }, width, height, ground, [base, light, dark], seed) {
  box(base, 0, ground, width, height);
  box(light, 0, ground, width, 2);
  const deep = Math.max(1, height - ground);
  specks(dark, 0, ground + 4, width, deep, 240, seed, 5);
  const random = numbers(seed);
  for (let i = 0; i < 130; i++) {
    const [x, y] = [random(width), ground + 6 + random(deep)];
    line(light, x, y, x - 1, y - 3);
    line(light, x + 2, y, x + 3, y - 4);
  }
}

// Stone blocks, with battlements along the top
function drawBlocks({ box, slab }, x, y, w, h, color, seed) {
  const random = numbers(seed);
  box(shade(color, 0.55), x, y, w, h);
  for (let row = 0; row * 8 < h; row++) {
    for (let i = row % 2 ? -9 : 0; i < w; i += 18) {
      const from = Math.max(0, i);
      const wide = Math.min(w, i + 17) - from;
      if (wide > 1) slab(shade(color, [1, 1.08, 0.92][random(3)]), x + from, y + row * 8, wide, Math.min(7, h - row * 8));
    }
  }
  slab(shade(color, 1.25), x - 2, y - 4, w + 4, 6);
  for (let i = 0; i < w - 8; i += 24) slab(shade(color, 1.18), x + i, y - 15, 14, 12);
}

// The victory scene: fireworks and falling coins over the bank, the skillers
// jumping for joy and the PKers in a cage. Takes outfits, and t in seconds.
function drawVictory(canvas, skillers, pkers, t) {
  const { c, width, height, box, oval, poly, line, slab } = stage(canvas, 340);
  const ground = Math.round(height * 0.62);
  const middle = Math.round(width / 2);
  const bank = Math.min(300, width - 32);
  const left = middle - Math.round(bank / 2);

  ["#10152f", "#161d40", "#1d2650", "#263060", "#33396f"].forEach((color, i) => box(color, 0, (ground * i) / 5, width, ground));
  drawStars({ box }, width, Math.round(ground * 0.85), 120, t, "#8d97c9", 3);

  // Fireworks: each climbs, then bursts and falls
  const colors = ["#ffd23f", "#ff5a4a", "#6fd3ff", "#8dea5f", "#e58bff"];
  for (let i = 0; i < 16; i++) {
    const age = t - 0.2 - i * 0.5;
    if (age < 0 || age > 2) continue;
    const x = width * (0.12 + ((i * 0.37) % 0.76));
    const top = ground * (0.2 + ((i * 0.23) % 0.35));
    const color = colors[i % colors.length];
    if (age < 0.5) {
      const y = ground - (ground - top) * (age / 0.5);
      box("#fff0a0", x, y, 2, 6);
      box("#ff8a2b", x, y + 6, 1, 8);
      continue;
    }
    const spread = (age - 0.5) / 1.5;
    for (let j = 0; j < 48; j++) {
      const reach = [62, 36, 50][j % 3] * Math.sqrt(spread);
      const angle = (j / 48) * Math.PI * 2;
      if (spread > 0.7 && j % 4) continue; // They go out a few at a time.
      const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
      const [px, py] = [x + dx * reach, top + dy * reach + spread * spread * 28];
      if (spread < 0.55) line(shade(color, 0.55), px - dx * 7, py - dy * 7, px, py);
      box(spread < 0.12 ? "#ffffff" : j % 3 ? color : shade(color, 1.4), px, py, spread < 0.6 ? 2 : 1);
    }
  }

  backdrop(c, "victory", width, height, (p) => {
    drawBlocks(p, left, ground - 88, bank, 88, "#6d675d", 4);
    for (const x of [left + 32, left + bank - 60]) {
      p.slab("#4a463f", x - 3, ground - 67, 34, 38);
      p.box("#e0a840", x, ground - 64, 28, 32);
      p.box("#ffe08a", x + 1, ground - 63, 26, 18);
      p.box("#1c1610", x + 13, ground - 64, 2, 32);
      p.box("#1c1610", x, ground - 49, 28, 2);
      p.slab("#8b8478", x - 5, ground - 30, 38, 4);
    }
    p.round("#2a1a0c", middle - 25, ground - 60, 50, 61, 6);
    p.round("#ffcf6a", middle - 21, ground - 56, 42, 57, 5);
    p.oval("#fff0b8", middle - 14, ground - 46, 28, 40);
    p.slab("#54351a", middle - 32, ground - 86, 64, 21); // The sign, with a gold coin
    p.slab("#855a31", middle - 29, ground - 84, 58, 17);
    p.oval("#a87a12", middle - 8, ground - 84, 17, 17);
    p.oval("#ffd23f", middle - 8, ground - 84, 15, 15);
    p.oval("#fff0a0", middle - 5, ground - 81, 6, 6);
    drawMeadow(p, width, height, ground, ["#3f6b2c", "#5a9340", "#335823"], 7);
  });

  // The PKers, behind bars
  if (pkers.length) {
    const cage = pkers.length * 32 + 20;
    const x = Math.min(width - cage - 8, middle + Math.round(bank / 2) - cage + 12);
    const y = ground - 40;
    oval("#00000060", x - 6, y + 56, cage + 12, 12);
    box("#2a2523", x, y - 4, cage, 64);
    pkers.forEach((outfit, i) => {
      const shuffle = Math.floor(t * 2 + i) % 4 === 0 ? 2 : 0;
      drawPerson(c, spriteOf(outfit), x + 10 + i * 32 + shuffle, y + 10);
    });
    for (let bar = 0; bar <= cage - 3; bar += 11) {
      box("#6a6a72", x + bar, y - 4, 3, 64);
      box("#d0d0da", x + bar, y - 4, 1, 64);
    }
    slab("#6a6a72", x - 3, y - 11, cage + 6, 9);
    slab("#6a6a72", x - 3, y + 55, cage + 6, 7);
    for (let rivet = 4; rivet < cage; rivet += 11) for (const dy of [-7, 58]) box("#d0d0da", x + rivet, y + dy, 2, 1);
    slab("#d9b64c", x + cage / 2 - 5, y + 24, 11, 12);
    box(OUTLINE, x + cage / 2, y + 28, 2, 4);
  }

  // The skillers, jumping, in as many rows as it takes
  const each = 40;
  const perRow = Math.max(1, Math.min(5, Math.floor((width - 16) / each)));
  const rows = Math.ceil(skillers.length / perRow);
  skillers.forEach((outfit, i) => {
    const row = Math.floor(i / perRow);
    const inRow = row === rows - 1 ? skillers.length - row * perRow : perRow;
    const x = middle - (inRow * each) / 2 + (i % perRow) * each + 4;
    const y = ground + 32 + row * 44;
    const jump = Math.abs(Math.sin(t * 5 + i * 0.9)) * 18;
    oval("#00000050", x + 5 + jump / 6, y + 42, 22 - jump / 3, 6);
    drawPerson(c, spriteOf(outfit, "down", jump > 6 ? (i % 2 ? 0.5 : 1.5) : null, true), Math.round(x), Math.round(y - jump));
  });

  // Coins rain down once the party is going.
  for (let i = 0; i < 70; i++) {
    const fallen = (t - 0.8) * 110 - ((i * 37) % 320);
    if (fallen < 0) continue;
    const x = (i * 59 + 7) % width;
    const y = fallen % (height + 20);
    const wide = [7, 5, 2, 5][Math.floor(t * 8 + i) % 4]; // Spinning
    oval("#a87a12", x - wide / 2, y, wide, 7);
    oval("#ffd23f", x - wide / 2, y, wide, 6);
    if (wide > 4) box("#fff0a0", x - wide / 2 + 1, y + 2, 1, 2);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
}

// The skull over a PKer who is drawn at x, y
function drawSkull({ box, oval }, x, y) {
  oval(OUTLINE, x + 8, y - 22, 17, 14);
  box(OUTLINE, x + 11, y - 11, 11, 6);
  oval("#f4f0e4", x + 9, y - 21, 15, 12);
  box("#f4f0e4", x + 12, y - 11, 9, 5);
  for (const dx of [12, 18]) oval(OUTLINE, x + dx, y - 17, 4, 5);
  for (const dx of [14, 17]) box(OUTLINE, x + dx, y - 9, 1, 3);
  box(OUTLINE, x + 16, y - 12, 1, 2);
}

// A stack of coins standing at x, y. None of them sit quite straight.
function drawCoins({ oval, box }, x, y, count, seed) {
  for (let i = 0; i < count; i++) {
    const left = Math.round(x) - 8 + [0, 1, 0, -1, 0, 0, 1][(i * 3 + seed) % 7];
    const top = Math.round(y) - 7 - i * 4;
    oval("#5e430c", left - 1, top - 1, 18, 10); // Edge
    oval("#b98a1c", left, top + 2, 16, 6);
    box("#e0b83a", left + 3, top + 5, 2, 2); // Light down one side
    oval("#ffd23f", left, top, 16, 6);
    if (i < count - 1) continue;
    oval("#c9982a", left + 3, top + 1, 10, 4); // The face of the top one
    oval("#ffe98a", left + 4, top + 1, 8, 3);
  }
}

// The PKers have won: they dance among stacks of gold outside the bank, while the
// skillers' graves come up in front and their ghosts drift off. The bank is on
// fire if it was Elvarg who did it.
function drawPkVictory(canvas, skillers, pkers, t, burning) {
  const { c, width, height, box, oval, poly } = stage(canvas, 340);
  const ground = Math.round(height * 0.56);
  const middle = Math.round(width / 2);
  const bank = Math.min(300, width - 32);
  const left = middle - Math.round(bank / 2);

  ["#1a0a14", "#2a0f1a", "#40141d", "#5c1c1f", "#7d2a20"].forEach((color, i) => box(color, 0, (ground * i) / 5, width, ground));
  drawStars({ box }, width, Math.round(ground * 0.5), 60, t, "#a8707c", 5);

  backdrop(c, "pkvictory", width, height, (p) => {
    const moon = Math.round(width * 0.8);
    p.oval("#6b1f22", moon - 27, ground * 0.12 - 5, 54, 54);
    p.oval("#c9503a", moon - 20, ground * 0.12 + 2, 40, 40);
    p.oval("#e87b55", moon - 20, ground * 0.12 + 2, 36, 36);
    for (const [x, y, s] of [[-10, 12, 8], [4, 22, 10], [5, 8, 5]]) p.oval("#c9503a", moon + x, ground * 0.12 + y, s, s);
    drawBlocks(p, left, ground - 88, bank, 88, "#4a3f45", 4);
    // Smashed windows and doorway
    for (const x of [left + 32, left + bank - 60]) {
      p.slab("#2f282d", x - 3, ground - 67, 34, 38);
      p.box("#120c10", x, ground - 64, 28, 32);
      p.poly("#6d7f8c", [x, ground - 64], [x + 9, ground - 64], [x, ground - 50]);
      p.poly("#6d7f8c", [x + 28, ground - 32], [x + 28, ground - 45], [x + 16, ground - 32]);
    }
    p.round("#1a1014", middle - 25, ground - 60, 50, 61, 6);
    p.round("#0c070a", middle - 21, ground - 56, 42, 57, 5);
    drawMeadow(p, width, height, ground, ["#3a2a26", "#523a30", "#2a1d1c"], 7);
    // Bare trees
    for (const [x, lean] of [[Math.round(width * 0.06), 1], [Math.round(width * 0.95), -1]]) {
      const foot = ground + 14;
      p.line("#150d10", x, foot, x + lean * 3, foot - 74, 5);
      for (const [up, reach, rise, thick] of [[34, 22, 20, 3], [48, -16, 18, 3], [62, 15, 20, 2], [72, -11, 16, 2]]) {
        p.line("#150d10", x + lean * 2, foot - up, x + lean * reach, foot - up - rise, thick);
        p.line("#150d10", x + lean * reach * 0.6, foot - up - rise * 0.6, x + lean * (reach * 0.6 + 7), foot - up - rise * 0.6 - 11, 1);
      }
    }
  });

  if (burning) {
    // Flames along the top of the bank, and out of its windows
    const flame = (x, y, size) => {
      const lick = Math.sin(t * 9 + x * 1.7);
      const tall = size * (1.5 + lick * 0.25);
      for (const [color, part] of [["#c93412", 1], ["#ff9c2e", 0.68], ["#fff0a0", 0.34]]) {
        poly(color, [x - size * 0.5 * part, y], [x - size * 0.42 * part, y - tall * 0.5 * part], [x + lick * 3 * part, y - tall * part], [x + size * 0.45 * part, y - tall * 0.4 * part], [x + size * 0.5 * part, y]);
      }
    };
    c.globalAlpha = 0.1;
    for (const s of [360, 280, 200]) oval("#ff8a2b", middle - s / 2, ground - 90 - s / 3, s, s * 0.7);
    c.globalAlpha = 1;
    for (let i = 0; i * 19 < bank - 12; i++) flame(left + 14 + i * 19, ground - 86, 17 + ((i * 7) % 4) * 3);
    for (const x of [left + 46, left + bank - 46]) flame(x, ground - 33, 22);
    // Smoke
    for (let i = 0; i < 14; i++) {
      const age = (t * 0.35 + i / 14) % 1;
      const s = 14 + age * 34;
      c.globalAlpha = 0.35 * (1 - age);
      oval("#1a1216", left + ((i * 67) % bank) + Math.sin(t + i) * 6 - s / 2, ground - 110 - age * 110, s, s * 0.8);
    }
    c.globalAlpha = 1;
  }

  // Stacks of gold behind and beside the PKers, who dance on the ground among
  // them, with lower ones in front
  const feet = ground + 16;
  const crowd = pkers.length * 46;
  const span = Math.min(width - 12, crowd + 170);
  backdrop(c, "gold behind " + pkers.length, width, height, (p) => {
    p.oval("#00000060", middle - span / 2 - 6, ground - 4, span + 12, 34);
    for (const [row, base] of [ground + 2, ground + 9].entries()) {
      for (let i = 0, x = middle - span / 2 + 10 + row * 9; x <= middle + span / 2 - 10; i++, x += 18) {
        const out = Math.abs(x - middle) - crowd / 2;
        if (row && out < 6) continue; // Room to dance
        // Tallest just beside them, and lower towards the ends
        const tall = out < 0 ? 9 : 17 - out / 6;
        drawCoins(p, x, base, Math.max(3, Math.round(tall - row * 4 + ((i * 7 + row * 3) % 5) - 2)), i + row);
      }
    }
  });
  pkers.forEach((outfit, i) => {
    const x = Math.round(middle + (i - (pkers.length - 1) / 2) * 46 - 16);
    const jump = Math.abs(Math.sin(t * 4.2 + i * 1.1)) * 14;
    const y = Math.round(feet - 45 - jump);
    oval("#00000050", x + 5 + jump / 6, feet - 3, 22 - jump / 3, 6);
    drawPerson(c, spriteOf(outfit, "down", jump > 5 ? (i % 2 ? 0.5 : 1.5) : null, true), x, y);
    drawSkull({ box, oval }, x, y);
  });
  backdrop(c, "gold in front " + pkers.length, width, height, (p) => {
    for (let i = 0, x = middle - span / 2 + 16; x <= middle + span / 2 - 16; i++, x += 21) {
      const beside = Math.abs(x - middle) > crowd / 2;
      drawCoins(p, x, ground + 24 + (i % 2) * 5, (beside ? 4 : 1) + ((i * 5) % 3), i);
    }
  });
  // Glints, here and there
  for (let i = 0; i < 16; i++) {
    const shine = Math.sin(t * 3 + i * 2.4);
    if (shine < 0.8) continue;
    const side = i % 2 ? 1 : -1;
    const x = Math.round(middle + side * (crowd / 2 + 8 + ((i * 29) % Math.max(1, Math.round((span - crowd) / 2 - 20)))));
    const y = ground + 8 - ((i * 11) % 34);
    box("#ffffff", x - 2, y, 5, 1);
    box("#ffffff", x, y - 2, 1, 5);
  }

  // A grave for each skiller, one after another, and then their ghosts
  const each = 40;
  const perRow = Math.max(1, Math.min(8, Math.floor((width - 16) / each)));
  const rows = Math.ceil(skillers.length / perRow);
  skillers.forEach((outfit, i) => {
    const row = Math.floor(i / perRow);
    const inRow = row === rows - 1 ? skillers.length - row * perRow : perRow;
    const x = Math.round(middle - (inRow * each) / 2 + (i % perRow) * each + 4);
    const y = ground + 40 + row * 44;
    const up = Math.max(0, Math.min(1, (t - 0.5 - i * 0.18) / 0.35));
    if (up <= 0) return;
    c.save();
    c.beginPath();
    c.rect(x, y, 32, 48);
    c.clip();
    c.drawImage(tallSprites.grave, x, y + Math.round((1 - up) * 48));
    c.restore();
  });
  skillers.forEach((outfit, i) => {
    const row = Math.floor(i / perRow);
    const inRow = row === rows - 1 ? skillers.length - row * perRow : perRow;
    const age = (t - 2 - i * 0.3) / 4;
    if (age <= 0 || age >= 1) return;
    const x = middle - (inRow * each) / 2 + (i % perRow) * each + 4 + Math.sin(t * 2 + i) * 4;
    c.globalAlpha = 0.6 * Math.min(1, age * 5, (1 - age) * 3);
    drawPerson(c, spriteOf(outfit), Math.round(x), Math.round(ground + 40 + row * 44 - age * 90));
    c.globalAlpha = 1;
  });

  // Embers drifting up
  for (let i = 0; i < 36; i++) {
    const age = (t * (0.12 + (i % 5) * 0.03) + i * 0.137) % 1;
    box(i % 3 ? "#ff8a2b" : "#ffd23f", ((i * 71) % width) + Math.sin(t * 2 + i) * 8, height * (1 - age), age > 0.7 ? 1 : 2);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
}

// Jad bounding to the left. x is his middle, and y the ground under him.
function drawJadRunning(c, x, y, t) {
  const { box, oval } = pen(c);
  const stride = (t * 1.7) % 1; // Up off his front legs, then down on them
  const rear = Math.round(Math.max(0, Math.sin(stride * 2 * Math.PI)) * 5) / 10;
  const hop = Math.round(Math.abs(Math.sin(stride * Math.PI)) * 7);
  oval("#00000060", x - 62, y - 7, 124, 14);
  // Dust, kicked up behind him as he lands
  for (let i = 0; i < 9; i++) {
    const age = (stride + i / 9) % 1;
    const see = c.globalAlpha;
    c.globalAlpha = see * (1 - age) * 0.8;
    box(i % 2 ? "#a08a62" : "#c2ab7c", x + 42 + age * 46 + (i % 3) * 9, y - 3 - Math.sin(age * Math.PI) * (8 + (i % 4) * 4), 4, 4);
    c.globalAlpha = see;
  }
  const roar = Math.round(Math.max(0, Math.sin(t * 1.3)) * 5) / 5;
  const frame = kbdFrame({ sway: Math.round(Math.sin(stride * 2 * Math.PI) * 2), rear, roar, glow: roar > 0.5 ? JAD_FIRE : null }, drawJad);
  c.drawImage(frame, x - 48 - KBD.left, y - KBD.floor - KBD.over - hop);
}

// The title screen: outside the bank at night, where a PKer chases some
// skillers past, and then all of them come back with Jad behind them.
function drawTitle(canvas, t) {
  const { c, width, height, box, oval, poly } = stage(canvas, 440);
  const ground = Math.round(height * 0.72);
  const middle = Math.round(width / 2);
  const bank = Math.min(600, width * 0.78);
  const left = Math.round(middle - bank / 2);
  const path = ground + 28;
  const towers = [left - 12, Math.round(left + bank - 56)];

  backdrop(c, "sky", width, height, (p) => {
    const sky = ["#0d112b", "#12173a", "#181e47", "#1f2654", "#272d60", "#31346a", "#3f3a70", "#514272", "#64496f"];
    sky.forEach((color, i) => p.box(color, 0, (ground * i) / sky.length, width, ground));
    const moon = Math.round(width * 0.86);
    p.oval("#2b3266", moon - 36, 14, 72, 72);
    p.oval("#454b7c", moon - 29, 21, 58, 58);
    p.oval("#d8cda9", moon - 22, 28, 44, 44);
    p.oval("#f7efd8", moon - 22, 28, 40, 41);
    for (const [x, y, s] of [[-12, 38, 9], [3, 52, 12], [4, 35, 6], [-8, 56, 6]]) p.oval("#d8cda9", moon + x, y, s, s - 1), p.oval("#e8dfc0", moon + x + 1, y + 1, s - 2, s - 3);
  });
  drawStars({ box }, width, Math.round(ground * 0.6), 150, t, "#7d86bd", 9);

  backdrop(c, "title", width, height, (p) => {
    // Far hills
    for (const [color, high, wave, off] of [["#2e2b55", 66, 0.011, 0], ["#232146", 44, 0.017, 2]]) {
      for (let x = 0; x < width; x += 2) {
        const top = ground - high - Math.round(Math.sin(x * wave + off) * 20 + Math.sin(x * wave * 2.7 + 1) * 9);
        p.box(color, x, top, 2, ground - top);
        if (x % 14 === 0) p.poly(color, [x - 5, top + 3], [x, top - 11], [x + 5, top + 3]);
      }
    }
    // The bank, with a tower at each end
    drawBlocks(p, left, ground - 124, bank, 124, "#565069", 2);
    towers.forEach((x, i) => {
      drawBlocks(p, x, ground - 192, 68, 192, "#5f5974", 5 + i);
      p.box("#6b4524", x + 33, ground - 236, 2, 32); // A flag on each
    });
    for (let x = left + 88; x < left + bank - 100; x += 56) p.slab("#8a84a0", x - 4, ground - 58, 32, 4);
    drawMeadow(p, width, height, ground, ["#2c4a28", "#41693a", "#223c1f"], 5);
    p.box("#7c6a49", 0, path, width, 44);
    p.box("#9a865e", 0, path, width, 2);
    p.box("#55482f", 0, path + 42, width, 2);
    p.specks("#6b5b3e", 0, path + 4, width, 36, 130, 3, 6);
    p.specks("#94815a", 0, path + 4, width, 36, 110, 4, 3);
  });
  for (const x of towers) {
    const wave = Math.sin(t * 4 + x) * 3;
    poly("#c0392b", [x + 35, ground - 236], [x + 58, ground - 232 + wave], [x + 50, ground - 228 + wave], [x + 58, ground - 222 + wave], [x + 35, ground - 220]);
  }
  const glow = (x, y, w, h) => {
    const warm = Math.sin(t * 5 + x) > 0.7;
    box("#1c1626", x - 2, y - 2, w + 4, h + 4);
    box(warm ? "#ffcf6a" : "#ffc04d", x, y, w, h);
    box(warm ? "#ffeaa8" : "#ffdc8a", x + 2, y + 2, w - 4, h / 2);
    box("#1c1626", x + w / 2 - 1, y, 2, h);
    box("#1c1626", x, y + h / 2, w, 2);
  };
  for (const x of towers) glow(x + 26, ground - 156, 16, 26), glow(x + 26, ground - 88, 16, 26);
  for (let x = left + 88; x < left + bank - 100; x += 56) glow(x, ground - 88, 24, 28);

  for (const [x, y] of [[0.02, 0], [0.07, 14], [0.13, 6], [0.88, 8], [0.93, 16], [0.98, -2]]) c.drawImage(tallSprites.T, Math.round(width * x) - 32, ground - 80 + y, 64, 96);

  // Braziers beside the door, with flames that dance
  for (const x of [Math.round(middle - bank * 0.36), Math.round(middle + bank * 0.36)]) {
    const flicker = Math.floor(t * 8 + x) % 3;
    c.globalAlpha = 0.09;
    for (const s of [110, 84, 58]) oval("#ffb040", x - s / 2, ground - 40 - s / 2, s, s);
    c.globalAlpha = 1;
    poly("#3a3630", [x - 3, ground - 18], [x + 3, ground - 18], [x + 9, ground + 12], [x - 9, ground + 12]);
    poly("#c93412", [x - 12, ground - 24], [x - 10, ground - 38 - flicker * 2], [x - 5, ground - 32], [x + flicker - 1, ground - 52 + flicker * 2], [x + 6, ground - 34], [x + 10, ground - 40 + flicker * 3], [x + 12, ground - 24]);
    poly("#ff9c2e", [x - 9, ground - 24], [x - 5, ground - 34 + flicker], [x + 1 - flicker, ground - 44 + flicker], [x + 5, ground - 32], [x + 9, ground - 24]);
    poly("#fff0a0", [x - 5, ground - 24], [x, ground - 34 + flicker * 2], [x + 5, ground - 24]);
    poly("#4a463f", [x - 15, ground - 26], [x + 15, ground - 26], [x + 8, ground - 14], [x - 8, ground - 14]);
    box("#8b8478", x - 15, ground - 27, 30, 2);
  }

  // The chase: to the right, a PKer after some skillers. Then back to the left,
  // still after them, with Jad after the PKer.
  const speed = 90;
  const there = (width + 420) / speed; // Seconds each way takes, until the last of them is out of sight
  const back = (width + 620) / speed;
  const at = t % (there + back);
  const turn = at >= there;
  const gone = (turn ? at - there : at) * speed;
  const dir = turn ? "left" : "right";
  const place = (ahead) => Math.round(turn ? width + 240 - gone - ahead : -260 + gone + ahead); // How far ahead of the PKer
  if (turn) drawJadRunning(c, place(-112), path + 36, t);
  for (const [outfit, ahead] of [[6, 0], [1, 68], [9, 112], [2, 160], [5, 208]]) {
    const [x, y] = [place(ahead), path - 12 + (ahead % 3) * 6];
    oval("#00000050", x + 5, y + 42, 22, 6);
    drawPerson(c, spriteOf(outfit, dir, t * 3.4 + ahead / 40, true), x, y);
    if (!ahead) drawSkull({ box, oval }, x, y);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
}
