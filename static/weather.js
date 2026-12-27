"use strict";
// Fog, rain and nightfall: how they look over the map, and their line under
// your goal. weather.py decides when they come, and how far you can see.

const WEATHER = {
  fog: { name: "Fog", unseen: [112, 124, 130, 0.86], comes: "fogRolls", stays: "wind", every: 4 },
  rain: { name: "Rain", unseen: [12, 20, 34, 0.8], comes: "thunder", stays: "rain", inside: "rainOnRoof", every: 2 },
  night: { name: "Night", unseen: [3, 5, 18, 0.88], comes: "owl", stays: "crickets", every: 5 },
};

function showWeather({ weather, you, settings, sabotage }) {
  $("weather").hidden = !weather;
  if (!weather) return;
  const { name } = WEATHER[weather.kind];
  const dark = sabotage?.kind === "lights" && !you.imposter;
  const usual = settings[you.imposter ? "imposterVision" : "vision"];
  const text = name + (you.alive && !dark && usual > 3 ? ": you can't see as far" : "") + (weather.seconds === null ? "" : " (" + weather.seconds + "s)");
  if ($("weather").textContent !== text) $("weather").textContent = text;
}

// What goes over the tiles you cannot see. It turns from the usual shade into
// that of the weather as it closes in.
function unseenColor(weather) {
  const usual = [10, 8, 6, 0.72];
  if (!weather) return "rgba(" + usual + ")";
  const { unseen } = WEATHER[weather.kind];
  return "rgba(" + usual.map((n, i) => (i < 3 ? Math.round(n + (unseen[i] - n) * weather.depth) : n + (unseen[i] - n) * weather.depth)) + ")";
}

// A square of drifting fog that joins up with itself on every side
const FOG_SIZE = 128;
const fogPatch = (() => {
  let made = null;
  return () => {
    if (made) return made;
    made = newCanvas(FOG_SIZE, FOG_SIZE);
    const c = made.getContext("2d");
    const wave = (n, times, off) => Math.sin(((n * times) / FOG_SIZE + off) * 2 * Math.PI);
    for (let y = 0; y < FOG_SIZE; y += 2) {
      for (let x = 0; x < FOG_SIZE; x += 2) {
        const thick = wave(x, 1, 0.1) * wave(y, 2, 0.3) + 0.7 * wave(x + y, 2, 0.6) + 0.5 * wave(x - 2 * y, 1, 0.2) + 0.35 * wave(3 * x + y, 1, 0.8);
        const step = Math.max(0, Math.min(4, Math.floor((thick + 1.1) * 1.8))); // A few flat shades, like the rest of the art
        c.fillStyle = "rgba(222,230,232," + step * 0.055 + ")";
        c.fillRect(x, y, 2, 2);
      }
    }
    return made;
  };
})();

// Things that give off light at night: braziers and ranges
const LIGHTS = "ZR";
function lightsOf(map) {
  const found = [];
  map.objects.forEach((row, y) => [...row].forEach((kind, x) => LIGHTS.includes(kind) && found.push([x, y, 3.2])));
  return found;
}

const nightLayer = newCanvas(1, 1);
function drawNight(c, depth, { sx, sy, scale, width, height, me, now, open }) {
  // One pixel of it for each of the map's
  const [left, top] = [Math.floor(camera.x), Math.floor(camera.y)];
  const [wide, high] = [Math.ceil(width / scale) + 2, Math.ceil(height / scale) + 2];
  if (nightLayer.width !== wide || nightLayer.height !== high) Object.assign(nightLayer, { width: wide, height: high });
  const n = nightLayer.getContext("2d");
  n.globalCompositeOperation = "source-over";
  n.clearRect(0, 0, wide, high);
  n.fillStyle = "rgba(10,14,52," + 0.66 * depth + ")";
  n.fillRect(0, 0, wide, high);
  game.lights ??= [...lightsOf(game.map), ...Object.values(game.doors).flatMap((spots) => spots.map(([x, y]) => [x, y, 1.7]))];
  const flicker = Math.sin(now / 170) * 0.08 + Math.sin(now / 71) * 0.05;
  const shown = game.lights.filter(([x, y]) => (x + 5) * TILE > left && (x - 5) * TILE < left + wide && (y + 5) * TILE > top && (y - 5) * TILE < top + high);
  const glow = (color, x, y, reach) => {
    for (const [part, strength] of [[1, 0.3], [0.72, 0.4], [0.45, 0.55]]) {
      n.fillStyle = color(strength);
      n.beginPath();
      n.arc((x + 0.5) * TILE - left, (y + 0.5) * TILE - top, reach * part * TILE, 0, 2 * Math.PI);
      n.fill();
    }
  };
  n.globalCompositeOperation = "destination-out";
  const clear = (strength) => "rgba(0,0,0," + strength + ")";
  for (const [x, y, reach] of shown) glow(clear, x, y, reach + flicker);
  glow(clear, me.x, me.y, 2.4);
  // Lamps are lit in the building you are in.
  n.fillStyle = "rgba(0,0,0,0.92)";
  for (const b of open) n.fillRect(b.left * TILE - left, b.top * TILE - top, (b.right - b.left + 1) * TILE, (b.bottom - b.top + 1) * TILE);
  n.globalCompositeOperation = "source-over";
  for (const [x, y, reach] of shown) glow((strength) => "rgba(255,150,40," + strength * 0.2 * depth + ")", x, y, reach + flicker);
  c.drawImage(nightLayer, sx(left), sy(top), wide * scale, high * scale);
}

// Over the map but under names and arrows. It stays out of the building you
// are in. now is 0 for people who would rather nothing moved.
function drawWeather(c, { kind, depth }, { sx, sy, scale, width, height, me, now }) {
  const open = game.buildings.filter((b) => b.shown <= 0.5 && (game.state.settings.roofs || within(b, Math.round(me.x), Math.round(me.y))));
  if (kind === "night") return drawNight(c, depth, { sx, sy, scale, width, height, me, now, open });
  c.save();
  c.beginPath();
  c.rect(0, 0, width, height);
  for (const b of game.buildings.filter((it) => it.shown <= 0.5)) {
    const [x, y] = [sx(b.left * TILE), sy(b.top * TILE)];
    c.rect(x, y, sx((b.right + 1) * TILE) - x, sy((b.bottom + 1) * TILE) - y);
  }
  c.clip("evenodd");
  if (kind === "fog") {
    c.fillStyle = "rgba(190,202,206," + 0.2 * depth + ")";
    c.fillRect(0, 0, width, height);
    c.globalAlpha = depth;
    const size = FOG_SIZE * scale;
    for (const [speed, rise, off] of [[0.006, 0.0015, 0], [-0.0035, 0.002, 60]]) {
      const at = (n, from) => (((((from - n) % FOG_SIZE) + FOG_SIZE) % FOG_SIZE) - FOG_SIZE) * scale;
      for (let y = at(camera.y, now * rise + off); y < height; y += size)
        for (let x = at(camera.x, now * speed + off); x < width; x += size) c.drawImage(fogPatch(), Math.round(x), Math.round(y), size, size);
    }
  } else {
    c.fillStyle = "rgba(22,34,66," + 0.34 * depth + ")";
    c.fillRect(0, 0, width, height);
    // Each drop falls down a square of the map that repeats, and splashes.
    const span = 96;
    const px = scale / 2;
    const drops = Math.round(46 * depth);
    for (let i = 0; i < drops; i++) {
      const turn = now / 520 + i * 0.618;
      const fall = turn % 1;
      const seed = Math.floor(turn) * 37 + i * 53;
      const [landX, landY] = [(seed * 29) % span, (seed * 17 + i * 7) % span];
      const first = (land, from) => land + Math.floor((from - land) / span) * span;
      for (let y = first(landY, camera.y); (y - camera.y) * scale < height + 60 * scale; y += span) {
        for (let x = first(landX, camera.x); (x - camera.x) * scale < width + 20 * scale; x += span) {
          const [a, b] = [Math.round((x - camera.x) * scale), Math.round((y - camera.y) * scale)];
          if (fall < 0.8) {
            const up = (0.8 - fall) * 70 * scale;
            c.fillStyle = "#a9cdf0a0";
            for (let part = 0; part < 4; part++) c.fillRect(Math.round(a + up * 0.2 + part * px), Math.round(b - up - part * 4 * px), px, 4 * px);
          } else {
            const wide = (fall - 0.8) * 5; // 0 to 1
            c.fillStyle = "rgba(200,226,250," + 0.7 * (1 - wide) + ")";
            c.fillRect(Math.round(a - (1 + 3 * wide) * px), b, px, px);
            c.fillRect(Math.round(a + (1 + 3 * wide) * px), b, px, px);
            c.fillRect(a, Math.round(b - 2 * px * wide), px, px);
          }
        }
      }
    }
  }
  c.restore();
}

// ---------- Footprints and lightning ----------

// Each is where someone stepped off a tile, and which way: [x, y, dx, dy, age in ticks]
const TRACKS_SHOWN = 2; // Seconds, from once they have walked on
function drawTracks(c, tracks, { sx, sy, scale, since }) {
  const px = scale / 2;
  for (const [x, y, dx, dy, age] of tracks) {
    const old = ((age - 1) * game.tickMs + since) / 1000;
    if (old < 0 || old >= TRACKS_SHOWN) continue;
    const [cx, cy] = [(x + 0.5) * TILE, (y + 0.5) * TILE + 3];
    const long = Math.hypot(dx, dy);
    const [ax, ay] = [dx / long, dy / long];
    c.globalAlpha = 0.85 * Math.min(1, (TRACKS_SHOWN - old) / 0.6);
    for (const [along, side] of [[-4, -2.4], [3.5, 2.4]]) {
      const [fx, fy] = [sx(cx + ax * along - ay * side), sy(cy + ay * along + ax * side)];
      for (const [color, grow] of [["#7d5f3c", px], ["#1f130a", 0]]) {
        c.fillStyle = color;
        // A sole and a heel behind it
        for (const [back, size] of [[0, 4], [3.4, 3]]) {
          const half = (size / 2) * px + grow;
          c.fillRect(Math.round(fx - ax * back * px * 1.4 - half), Math.round(fy - ay * back * px * 1.4 - half), Math.round(half * 2), Math.round(half * 2));
        }
      }
    }
  }
  c.globalAlpha = 1;
}

const FLASH_LENGTH = 500;
const flashing = (now) => now - (game.flashAt ?? -Infinity) < FLASH_LENGTH;
function inSight(x, y) {
  const { sight, players } = game.state;
  if (!sight) return true;
  const me = players.find((p) => p.id === game.id);
  const reach = (sight.length - 1) / 2;
  return sight[y - me.y + reach]?.[x - me.x + reach] === "1";
}
// One soft flash that only fades, as flicker is bad for some people
function drawFlash(c, width, height, now) {
  if (!flashing(now)) return;
  c.fillStyle = "rgba(226,236,255," + 0.45 * (1 - (now - game.flashAt) / FLASH_LENGTH) ** 2 + ")";
  c.fillRect(0, 0, width, height);
}
// Everyone it shows, on the maps
function markPeople(c, tile, unit) {
  for (const { id, x, y } of game.state.players) {
    if (id === game.id) continue;
    for (const [color, size] of [["#000", 8], ["#fff", 5]]) {
      c.fillStyle = color;
      c.fillRect(Math.round((x + 0.5) * tile - (size / 2) * unit), Math.round((y + 0.5) * tile - (size / 2) * unit), size * unit, size * unit);
    }
  }
}
