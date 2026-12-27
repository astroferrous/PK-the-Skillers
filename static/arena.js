"use strict";

// The PvP arena: teams, health, sharks, special attacks, and the hotbar with your weapons.
// The rules are in arena.py.

const TEAM_COLORS = { 1: "#5fa8ff", 2: "#ff5a48" };
const STYLES = [["melee", "Melee"], ["magic", "Magic"], ["ranged", "Ranged"]];
const SHARK_KEY = "5"; // After the four weapons
// Those that sound the same whether it is a special attack or not
const SAME_MOVE = [...JUST_ATTACKS, "whip", "scimitar"];
const LUNGE_LANDS = 200; // Milliseconds

const fighting = () => Boolean(game?.state.arena && game.state.phase === "play");
const teamOf = (id) => game.state.roster.find((r) => r.id === id)?.team;

// The people drawn at a spot on the map, with whoever is in front first
function peopleAt(spot) {
  const now = performance.now();
  return [...game.players.values()]
    .map((player) => ({ player, ...position(player, now) }))
    // Characters are a tile and a half tall.
    .filter(({ player, x, y }) => player.id !== game.id && !roofOver(Math.round(x), Math.round(y)) && spot.x >= x && spot.x < x + 1 && spot.y >= y - 0.65 && spot.y < y + 0.9)
    .sort((a, b) => b.y - a.y)
    .map(({ player }) => player);
}
const canFight = (player) => Boolean(fighting() && game.state.arena.you && game.state.arena.health[player.id] > 0 && teamOf(player.id) !== teamOf(game.id));
// Whoever a click would attack
const foeAt = (spot) => (fighting() && game.state.arena.you ? peopleAt(spot).find(canFight) : undefined);

function attackPlayer(player, spot) {
  if (spot) game.mark = { ...spot.screen, at: performance.now(), color: "#ff3030" };
  game.aim = null;
  send({ type: "fight", id: player.id });
}

// Has someone act out a blow on a tile. Gives when each of its hits lands.
function strikeAt(attacker, { kind, special }, to, now, still) {
  const move = special ? kind : (BASICS[kind] ?? kind);
  const acts = !still && attacker && move in MOVES;
  if (attacker && to) {
    const from = attacker.route.at(-1);
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    if (dx || dy) attacker.dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
    attacker.strike = acts ? { kind: move, start: now, x: to[0], y: to[1] } : null;
    attacker.swungAt = acts ? -Infinity : now;
  }
  return (i) => now + (still ? 0 : acts ? (MOVES[move][i] ?? 0) * SPEC_SECONDS * 1000 : LUNGE_LANDS);
}

// The dummies by the bank, in the lobby
const HIT_SPOTS = { 1: [[0, 0]], 2: [[-5, -3], [5, 3]], 3: [[0, -6], [-7, 3], [7, 3]], 4: [[0, -7], [-7, 0], [7, 0], [0, 7]] };
const DUMMY_ICE = 2200; // Milliseconds
const canSpec = () => { const { weapon } = myGear() ?? {}; return weapon in SPEC_HITS || weapon === "staff"; };
function followDummies({ specs, phase }, before, now) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  game.dummyHits = phase === "lobby" ? (game.dummyHits ?? []).filter(({ at }) => now - at < 1200) : [];
  if (phase !== "lobby") {
    game.dummyIce = null;
    for (const player of game.players.values()) player.dummy = undefined;
  }
  for (const { id, by, kind, hits, best, special, spot } of specs) {
    if (!spot || before.specs.some((s) => s.id === id)) continue;
    const [x, y] = spot;
    const attacker = game.players.get(by);
    const landing = strikeAt(attacker, { kind, special }, spot, now, still);
    if (attacker) attacker.dummy = kind === "staff" ? undefined : { x, y };
    if (kind === "staff" && special) game.dummyIce = { x, y, at: now };
    hits.forEach((amount, i) => game.dummyHits.push({ x, y, amount, best: best[i], at: landing(i), i, of: hits.length }));
  }
}
// It rocks when it is hit.
function drawDummy(c, sprite, x, y, left, top, { scale, now, still }) {
  const hit = game.dummyHits?.findLast((h) => h.x === x && h.y === y && h.amount && now >= h.at);
  const age = hit ? (now - hit.at) / 1000 : 9;
  const lean = still || age > 0.6 ? 0 : Math.sin(age * 26) * 0.14 * (1 - age / 0.6) * (hit.best ? 1.6 : 1);
  c.save();
  c.translate(left + 8 * scale, top + 22 * scale);
  c.rotate(lean);
  c.drawImage(sprite, -8 * scale, -22 * scale, 16 * scale, 24 * scale);
  c.restore();
  const { dummyIce: ice } = game;
  if (ice && ice.x === x && ice.y === y && now - ice.at < DUMMY_ICE) drawIce(c, still ? 2 : (now - ice.at) / 1000, left, top, scale / FINE);
}

// New blows, to act out, and to show the hits once they land
function followArena({ arena, phase, specs, bodies }, before, now) {
  if (!arena || !["play", "over"].includes(phase)) {
    game.blows = [];
    return;
  }
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  game.blows = (game.blows ?? []).filter(({ at }) => now - at < 1200);
  for (const { id, by, target, kind, hits, best, special } of specs) {
    if (before.specs.some((s) => s.id === id)) continue;
    const [attacker, other] = [game.players.get(by), game.players.get(target)];
    const landing = strikeAt(attacker, { kind, special }, other?.route.at(-1), now, still);
    if (attacker?.strike && other) attacker.strike.target = target;
    if (attacker && other) attacker.lungeAt = kind === "staff" ? null : target; // With bare hands
    hits.forEach((amount, i) => {
      game.blows.push({ target, amount, best: best[i], at: landing(i), i, of: hits.length });
    });
  }
  // Nobody falls before the blow that beat them has landed.
  for (const { id } of bodies) {
    if (before.bodies.some((b) => b.id === id)) continue;
    game.deaths.set(id, Math.max(now, ...game.blows.filter((b) => b.target === id).map((b) => b.at)));
  }
}

// Health over everyone, and the hits
function drawArena(c, people, { sx, sy, unit, now }) {
  const { health, full, weak } = game.state.arena;
  for (const { x, y, player } of people) {
    if (!(player.id in health)) continue;
    // What has yet to land does not count yet.
    const coming = game.blows.filter((b) => b.target === player.id && b.at > now).reduce((sum, b) => sum + b.amount, 0);
    if (!health[player.id] && !coming && !(now - game.deaths.get(player.id) < 1000)) continue; // Long gone
    if (weak.includes(player.id)) drawCracked(c, sx((x + 0.5) * TILE) + 19 * unit, sy(y * TILE - 12) - 3 * unit, unit);
    drawHealthBar(c, (100 * Math.min(full, health[player.id] + coming)) / full, sx((x + 0.5) * TILE), sy(y * TILE - 12), unit);
  }
  for (const { target, amount, best, at, i, of } of game.blows) {
    const to = spotOf(target, now);
    if (!to) continue;
    const age = (now - at) / 1000;
    if (age < 0 || age >= 1.2) continue;
    const [a, b] = of === 1 ? [0, 0] : of === 2 ? [[-5, -3], [5, 3]][i] : of === 3 ? [[0, -6], [-7, 3], [7, 3]][i] : [[0, -7], [-7, 0], [7, 0], [0, 7]][i];
    drawHit(c, amount, sx(to.x * TILE + 8 + a), sy(to.y * TILE + 3 + b), unit * 0.75, age, best);
  }
}

// A broken shield, beside the health of anyone a warhammer has weakened
function drawCracked(c, x, y, unit) {
  const { poly, line } = pen(c);
  const at = ([a, b]) => [x + a * unit, y + b * unit];
  poly("#000", ...[[-1, -1], [12, -1], [12, 7], [5.5, 14], [-1, 7]].map(at));
  poly("#c0392b", ...[[0.5, 0.5], [10.5, 0.5], [10.5, 6.5], [5.5, 12], [0.5, 6.5]].map(at));
  poly("#ff8a70", ...[[0.5, 0.5], [5, 0.5], [3.5, 5], [0.5, 5]].map(at));
  for (const [from, to] of [[[7, 0], [4.5, 4]], [[4.5, 4], [7, 6.5]], [[7, 6.5], [5, 12]]]) line("#000", ...at(from), ...at(to), 1.6 * unit);
}

// A ring in their team's colour, on the ground under someone
function drawTeamRing(c, player, left, top, scale) {
  const team = teamOf(player.id);
  if (!team) return;
  c.lineWidth = 1.2 * scale;
  c.strokeStyle = game.state.arena.you?.target === player.id && Math.floor(performance.now() / 250) % 2 ? "#ffffff" : TEAM_COLORS[team];
  c.beginPath();
  c.ellipse(left + 8 * scale, top + 22.5 * scale, 7 * scale, 3.2 * scale, 0, 0, Math.PI * 2);
  c.stroke();
}

// One slot of the hotbar, or of the loadout, with its key in the corner
function hotSlot(item, key, about) {
  const button = slotButton(items[item].name, gearPicture(item), false, about);
  const press = document.createElement("kbd");
  press.textContent = key;
  button.append(press);
  return button;
}

// In the lobby the hotbar shows what you will bring, and clicking it changes that.
function useSlot(i) {
  if (game.state.phase === "lobby") openLoadout(i);
  else send({ type: "swap", item: game.state.arena.loadout[i] });
}

function showArena({ arena, phase, you, roster }) {
  const mine = phase === "play" && you.alive ? arena?.you : null;
  const picking = Boolean(arena) && phase === "lobby";
  $("fight").hidden = !mine && !picking;
  $("fight").classList.toggle("picking", picking);
  $("game").classList.toggle("arena-lobby", picking);
  if (!picking && $("loadout").open) $("loadout").close();
  // A phone has no room for the other panels as well, so they fold away for the fight.
  const small = innerWidth <= 560;
  if (Boolean(mine) !== $("game").classList.contains("in-fight")) {
    $("game").classList.toggle("in-fight", Boolean(mine));
    if (small) for (const id of ["lobby", "corner", "settings", "chat"]) setFold($(id), Boolean(mine) || foldedNow(id));
  }
  if (!mine && !picking) {
    delete game.shown.weapons;
    return;
  }
  const weapon = mine ? roster.find((r) => r.id === game.id).gear.weapon : null;
  when("weapons", [arena.loadout, weapon, picking], () => {
    $("fight-weapons").replaceChildren(
      ...arena.loadout.map((item, i) => {
        const button = hotSlot(item, i + 1, items[item].name + (picking ? ": click to change" : " (" + (i + 1) + ")"));
        if (mine) button.setAttribute("aria-pressed", String(weapon === item));
        button.addEventListener("click", () => useSlot(i));
        return button;
      }),
    );
  });
  for (const id of ["fight-top", "eat", "special"]) $(id).hidden = picking;
  $("fight-pick").hidden = !picking;
  if (!mine) return;
  $("fight-health").firstElementChild.style.width = (100 * mine.health) / arena.full + "%";
  $("fight-health").lastElementChild.textContent = mine.health + " / " + arena.full;
  $("fight-health").classList.toggle("low", mine.health <= 0.3 * arena.full);
  $("eat").disabled = !mine.sharks || mine.eating || mine.health >= arena.full;
  $("eat-left").textContent = mine.sharks;
  $("eat").title = mine.sharks ? "Eat a shark (" + SHARK_KEY + ")" : "No sharks left";
  $("eat").setAttribute("aria-label", mine.sharks ? "Eat a shark, " + mine.sharks + " left" : "No sharks left");
  $("special").disabled = !mine.canSpecial || mine.special < mine.cost;
  $("special").setAttribute("aria-pressed", String(mine.armed > 0));
  $("special").style.setProperty("--full", mine.special + "%");
  const hint = document.createElement("small");
  hint.textContent = "(Space)";
  $("special").replaceChildren(...(mine.canSpecial ? [(mine.armed > 1 ? "2 specs " : "Special ") + mine.special + "%", hint] : ["No special"]));
  $("fight-time").textContent = Math.floor(arena.seconds / 60) + ":" + String(arena.seconds % 60).padStart(2, "0");
}

// ----- Picking what to bring -----

const loadout = { weapons: [], slot: 0 }; // What is picked, and which slot the next one goes in
function openLoadout(slot) {
  loadout.weapons = [...game.state.arena.loadout];
  loadout.slot = slot;
  showLoadout();
  if (!$("loadout").open) $("loadout").showModal();
  $("loadout-slots").children[slot].focus();
}
// Puts a weapon in the chosen slot. One that is already in another trades places.
function bring(item) {
  const { weapons, slot } = loadout;
  const at = weapons.indexOf(item);
  if (at >= 0) weapons[at] = weapons[slot];
  weapons[slot] = item;
  loadout.slot = (slot + 1) % weapons.length;
  save("loadout", weapons);
  send({ type: "loadout", weapons });
  showLoadout();
}
function showLoadout() {
  const { weapons, slot } = loadout;
  const had = $("loadout").contains(document.activeElement) ? document.activeElement.dataset.item : null;
  $("loadout-slots").replaceChildren(
    ...weapons.map((item, i) => {
      const button = hotSlot(item, i + 1, "Slot " + (i + 1) + ": " + items[item].name);
      button.setAttribute("aria-label", button.title);
      button.setAttribute("aria-pressed", String(i === slot));
      button.addEventListener("click", () => {
        loadout.slot = i;
        showLoadout();
        $("loadout-slots").children[i].focus(); // The buttons are new.
      });
      return button;
    }),
  );
  $("loadout-help").textContent = "Choose a weapon for slot " + (slot + 1) + ", now " + items[weapons[slot]].name + ". You start with slot 1 in hand.";
  $("loadout-weapons").replaceChildren(
    ...STYLES.flatMap(([kind, label]) => {
      const title = document.createElement("h3");
      title.textContent = label;
      const row = document.createElement("div");
      row.className = "slots";
      for (const { item } of game.state.arena.weapons.filter((w) => w.style === kind)) {
        const at = weapons.indexOf(item);
        const button = at < 0 ? slotButton(items[item].name, gearPicture(item), false, items[item].name) : hotSlot(item, at + 1, items[item].name + ", in slot " + (at + 1));
        button.dataset.item = item;
        button.setAttribute("aria-pressed", String(at >= 0));
        button.addEventListener("click", () => bring(item));
        row.append(button);
      }
      return [title, row];
    }),
  );
  if (had) $("loadout-weapons").querySelector('[data-item="' + had + '"]')?.focus();
}

let sharkCanvas = null;
function sharkPicture() {
  if (sharkCanvas) return sharkCanvas;
  sharkCanvas = newCanvas(32, 32);
  const { poly, line, box } = pen(sharkCanvas.getContext("2d"));
  poly("#8a5a34", [2, 18], [8, 11], [18, 9], [25, 14], [30, 8], [29, 17], [31, 25], [24, 20], [15, 24], [6, 23]);
  poly("#b98050", [3, 17], [9, 12], [18, 10], [24, 14], [16, 17], [8, 18]);
  poly("#8a5a34", [13, 10], [19, 3], [20, 10]);
  poly("#e6cfa8", [5, 21], [14, 20], [22, 19], [15, 23], [8, 23]);
  for (const x of [11, 14, 17]) line("#5f3a1e", x, 13, x - 1, 19);
  box("#1c1610", 6, 15, 2, 2);
  outline(sharkCanvas);
  return sharkCanvas;
}

// Everyone by team in the lobby's list, where the host can move them across
function teamRows(people, rowOf, hosting) {
  return [1, 2].flatMap((team) => {
    const title = document.createElement("li");
    title.className = "team";
    title.style.color = TEAM_COLORS[team];
    const members = people.filter((p) => p.team === team);
    title.textContent = "Team " + team + " (" + members.length + ")";
    return [
      title,
      ...members.map((entry) => {
        const row = rowOf(entry);
        if (hosting) {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "move";
          button.textContent = "To Team " + (3 - team);
          button.setAttribute("aria-label", "Move " + entry.name + " to Team " + (3 - team));
          button.addEventListener("click", () => send({ type: "team", id: entry.id, team: 3 - team }));
          row.append(button);
        }
        return row;
      }),
    ];
  });
}

// ----- The final kill cam -----

// The blow that ends it is shown in slow motion, from close up. at: when it
// began. lands: when the blow does, and slow: how much is slowed down, both in
// milliseconds as they would be at full speed. fit: how many tiles to show.
const SLOW_MOTION = 0.35; // How fast it goes
const AFTER_BLOW = 450; // How much of what follows the blow is slow too
const CAM_ZOOMS = 450; // How long the camera takes to close in

// Starts it, and says how much longer it takes than it would have
function startKillCam(fallen, specs, now, still) {
  const spec = specs.findLast((s) => s.target === fallen.id && s.hits.some((hit) => hit > 0));
  const name = (id) => game.state.roster.find((r) => r.id === id)?.name ?? "Someone";
  const killer = spec && game.players.get(spec.by);
  $("kill-who").textContent = spec ? name(spec.by) + " defeats " + name(fallen.id) : name(fallen.id) + " falls";
  $("kill-how").textContent = spec ? (items[spec.kind]?.name ?? "Bare hands") + (spec.special ? " special attack" : "") : "";
  $("kill-cam").hidden = false;
  $("game").classList.add("filming");
  const lands = game.deaths.get(fallen.id) - now;
  const at = killer ? position(killer, now) : fallen;
  game.lastKill = { ...fallen, x: (fallen.x + at.x) / 2, y: (fallen.y + at.y) / 2 };
  game.killCam = { at: now, lands, slow: still ? 0 : lands + AFTER_BLOW, still, fit: [Math.abs(fallen.x - at.x) + 4, Math.abs(fallen.y - at.y) + 5] };
  return still ? 1200 : game.killCam.slow / SLOW_MOTION - game.killCam.slow;
}
function endKillCam() {
  game.killCam = null;
  $("kill-cam").hidden = true;
  $("game").classList.remove("filming");
}

// The time as far as everything on the map goes
function clock(now) {
  const cam = holding() ? game.killCam : null;
  if (!cam) return now;
  const gone = now - cam.at;
  const slowed = cam.slow / SLOW_MOTION;
  return cam.at + (gone < slowed ? gone * SLOW_MOTION : cam.slow + gone - slowed);
}

function camScale({ at, fit, still }, scale, width, height, now) {
  const [across, down] = fit;
  // Clear of the bars, no farther out than usual, and with square pixels
  const close = Math.floor(Math.min(width / across, (height * 0.76) / down) / TILE / FINE) * FINE;
  const goal = Math.max(scale, Math.min(scale * 2.5, close));
  const u = still ? 1 : Math.max(0, Math.min(1, (now - at) / CAM_ZOOMS));
  return scale + (goal - scale) * (1 - (1 - u) ** 3);
}
// A jolt as the blow lands, in map pixels
function camShake({ at, lands, still }, now) {
  const since = now - at - lands;
  if (still || since < 0 || since > 160) return [0, 0];
  const much = 1.6 * (1 - since / 160);
  return [Math.sin(since / 6) * much, Math.cos(since / 8) * much * 0.6];
}

// The blow as it sounds that slowly, and a boom as it lands
function killCamSounds(kind) {
  const { lands, still } = game.killCam;
  sound.play(kind, 1, still ? 1 : SLOW_MOTION);
  setTimeout(() => game?.killCam && sound.play("finalBlow"), still ? 0 : lands / SLOW_MOTION);
}
