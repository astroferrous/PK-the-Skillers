"use strict";
// What to do next, the PKer's buttons, and where all the panels go.

// ---------- Your goal ----------

const roomAt = (x, y, spare = 0) => game.map.rooms.find((r) => x >= r.left - spare && x <= r.right + spare && y >= r.top - spare && y <= r.bottom + spare)?.name;
// The nearest place to do any of these activities, or whatever you have left
function nearestStep(kinds = activitiesLeft()) {
  const me = game.state.players.find((p) => p.id === game.id);
  if (!me || !kinds.length) return null;
  let best = null;
  for (const { kind, x, y } of game.stations) {
    const far = Math.max(Math.abs(x - me.x), Math.abs(y - me.y));
    if (kinds.includes(kind) && far < (best?.far ?? Infinity)) best = { kind, x, y, far };
  }
  if (!best) return null;
  const [dx, dy] = [best.x - me.x, best.y - me.y];
  // Which way, unless it is right here
  const [up, across] = [Math.abs(dy) * 2 > Math.abs(dx) && Math.abs(dy) > 3, Math.abs(dx) * 2 > Math.abs(dy) && Math.abs(dx) > 3];
  best.way = [up && (dy < 0 ? "north" : "south"), across && (dx < 0 ? "west" : "east")].filter(Boolean).join("-");
  best.place = roomAt(best.x, best.y) ?? roomAt(best.x, best.y, 2) ?? "";
  return best;
}

function goalText({ you, race, arena, clue = you.clue }) {
  if (you.watching) return "You will play in the next one.";
  if (arena) return you.alive ? "Click anyone on Team " + (teamOf(game.id) === 1 ? 2 : 1) + " to attack them." : "Your team can still win it.";
  if (you.imposter) {
    if (!you.alive) return you.canSabotage ? "You can still sabotage them." : "Watch how it ends.";
    if (you.killWait > 0) return "Blend in. You can kill in " + you.killWait + "s.";
    return killTarget(you) ? "You can kill! Make sure nobody sees." : "Ready to kill. Find a skiller on their own.";
  }
  if (race) {
    const mine = race.you ?? game.route ?? {};
    const { beaten = [], found, inside, route } = mine;
    if (race.hunt) {
      if (found) return "Get to the chest, through " + found + "'s crypt.";
      const key = route?.[beaten.length];
      return key ? "Next: dig into " + key + "'s mound and beat him." : "Your route is done. Stay alive!";
    }
    if (inside) return "Find the chest room" + (found && !beaten.includes(found) ? ", and beat " + found + "." : ".");
    if (found && beaten.length === 5) return "Take the hidden tunnel in " + found + "'s crypt.";
    return "Dig into a mound and beat the brother inside.";
  }
  const near = nearestStep();
  if (near) return "Next: " + ACTIVITY_NAMES[near.kind] + (near.place ? " (" + [near.place, near.way].filter(Boolean).join(", ") + ")" : "");
  return clue ? "Your tasks are done. Follow your clue scroll!" : "Your tasks are done. " + (you.alive ? "Look out for PKers!" : "");
}
function showGoal(state) {
  $("goal").hidden = state.phase !== "play";
  when("lobbyFold", state.phase === "lobby", () => setFold($("lobby"), foldedNow("lobby")));
  if (state.phase !== "play") return;
  const text = goalText(state);
  if ($("next").textContent !== text) $("next").textContent = text;
  showWeather(state);
  const { you, roster, settings } = state;
  const prey = roster.find((r) => r.id === you.bounty);
  $("bounty").hidden = !prey;
  const reward = prey ? "Bounty: " + prey.name + " (next kill " + settings.bounty + "% sooner)" : "";
  if ($("bounty").textContent !== reward) $("bounty").textContent = reward;
}

// ---------- The PKer's buttons ----------

Object.assign(PICTURES, {
  skull({ oval, box, poly }) {
    oval("#1b1712", 4, 2, 24, 22);
    box("#1b1712", 9, 19, 14, 11);
    oval("#e9e1cf", 5, 3, 22, 20);
    box("#e9e1cf", 10, 19, 12, 10);
    oval("#fffaf0", 8, 4, 12, 7);
    oval("#1b1712", 8, 11, 7, 8);
    oval("#1b1712", 17, 11, 7, 8);
    box("#ff5a46", 11, 14, 2, 2);
    box("#ff5a46", 20, 14, 2, 2);
    poly("#1b1712", [16, 18], [18, 22], [14, 22]);
    for (const x of [12, 15, 18]) box("#1b1712", x, 25, 1, 4);
  },
  iceBlock({ poly, line }) {
    poly("#17557d", [16, 1], [28, 7], [30, 23], [17, 31], [4, 25], [3, 8]);
    poly("#8fd4f5", [16, 3], [26, 8], [16, 13], [5, 9]);
    poly("#4fa8dc", [5, 9], [16, 13], [16, 29], [6, 24]);
    poly("#2f7fb8", [16, 13], [26, 8], [28, 22], [16, 29]);
    poly("#e6faff", [7, 11], [11, 13], [10, 21], [7, 19]);
    line("#c8f0ff", 19, 17, 25, 13, 2);
    line("#c8f0ff", 19, 23, 23, 20, 1);
  },
  dragonHead({ poly, oval, line }) {
    poly("#1c3d12", [2, 17], [9, 10], [9, 1], [15, 7], [23, 2], [22, 9], [30, 17], [30, 23], [20, 23], [16, 30], [6, 29]);
    poly("#4c8f30", [4, 17], [11, 11], [11, 5], [15, 10], [21, 6], [20, 11], [28, 18], [27, 21], [18, 21], [14, 27], [8, 27]);
    poly("#7cc24e", [8, 16], [14, 12], [20, 13], [25, 18], [15, 17]);
    oval("#ffd23f", 15, 14, 5, 4);
    poly("#1b1712", [17, 14], [18, 14], [18, 18], [17, 18]);
    for (const x of [21, 24, 27]) poly("#f4efe0", [x, 21], [x + 2, 21], [x + 1, 25]);
    line("#1b1712", 26, 17, 27, 18, 1);
  },
  teleblocked({ oval, line }) {
    oval("#2c0f4a", 2, 2, 28, 28);
    oval("#9a4ae0", 4, 4, 24, 24);
    oval("#e2c2ff", 8, 7, 9, 7);
    for (const [color, wide] of [["#1b1712", 7], ["#ff4a3a", 4]]) {
      line(color, 8, 8, 24, 24, wide);
      line(color, 24, 8, 8, 24, wide);
    }
  },
});
// What one says, with its key, and how much of its wait is left, from 1 down to 0
function setDeed(id, art, text, left, key) {
  const [canvas, label, press] = $(id).children;
  if (canvas.dataset.art !== art) {
    canvas.dataset.art = art;
    drawPicture(canvas, art);
  }
  if (label.textContent !== text) label.textContent = text;
  if (key && press.textContent !== String(key)) press.textContent = key;
  $(id).style.setProperty("--left", Math.max(0, Math.min(100, 100 * left)) + "%");
}

// ---------- Where the panels go ----------

const boxOf = (it) => {
  if (!it || it.hidden) return null;
  const at = it.getBoundingClientRect();
  return at.width && at.height ? at : null;
};
const HEAD_ONLY = 48; // As small as a panel can get

// Puts every panel beside the others, never over them. What there is no room for scrolls.
function arrange() {
  if ($("game").hidden || !game) return;
  const small = innerWidth <= 760;
  const gap = 8;
  const set = (id, name, value) => {
    if ($(id).style[name] !== value) $(id).style[name] = value;
  };
  const all = (ids) => ids.map((id) => [id, boxOf($(id))]).filter(([, box]) => box);
  const column = ["todo", "clue", "lobby"];
  const left = 10 + Math.max(0, ...all(column).map(([, box]) => box.width));
  const right = innerWidth - 10 - Math.max(0, ...all(["corner", "settings"]).map(([, box]) => box.width));

  // Along the bottom of a small screen: the place, your goal and then the buttons
  // Beside whatever is in the corner, or over it if that leaves too little room
  const corner = all(["handy", "chat", "emotes"]).map(([, box]) => box);
  const beside = innerWidth - 2 * (Math.max(0, ...corner.map((box) => box.right)) + gap);
  const over = small || beside < 330;
  set("actions", "width", (small ? innerWidth - 20 : over ? Math.min(640, innerWidth - 20) : Math.min(640, beside)) + "px");
  if (over) {
    let up = innerHeight - Math.min(innerHeight - 10, ...corner.map((box) => box.top)) + gap;
    if (!small) set("goal", "bottom", "");
    for (const id of small ? ["place", "goal", "actions"] : ["place", "actions"]) {
      set(id, "top", "auto");
      set(id, "bottom", up + "px");
      const box = boxOf($(id));
      if (box) up += box.height + 4;
    }
  } else for (const id of ["place", "actions", "goal"]) set(id, "bottom", "");

  // Down the middle of the top. Without enough room between the panels at the
  // sides, it goes right across instead, with those under it.
  $("game").style.setProperty("--column", right - 10 - gap + "px");
  const middle = innerWidth - 2 * Math.max(left, innerWidth - right) - 2 * gap;
  const top = ["visitor", "door", "map-pick", ...(small ? [] : ["goal"]), "boss", "alarm"];
  const across = middle < ($("map-pick").hidden ? 340 : 540);
  $("game").style.setProperty("--middle", (across ? innerWidth - 20 : middle) + "px");
  let down = 10;
  for (const id of top) {
    set(id, "top", down + "px");
    const box = boxOf($(id));
    if (box) down += box.height + gap;
  }
  const from = across ? down : 10;
  $("game").style.setProperty("--from", from + "px");

  // How far down the panels at the sides can go
  const low = [...all(["handy", "emotes", "chat", ...(small ? ["place", "goal"] : over ? ["place"] : [])]).map(([, box]) => box), ...[...$("actions").children].filter((it) => it.id !== "prayers").map(boxOf).filter(Boolean)];
  const floor = (a, b) => Math.min(innerHeight - 10, ...low.filter((box) => box.left < b && box.right > a).map((box) => box.top - gap));
  $("game").style.setProperty("--map-high", (boxOf($("corner"))?.height ?? 0) + "px");
  $("game").style.setProperty("--right-floor", floor(right, innerWidth) + "px");

  // Your tasks, your clue and the lobby, one under the other
  const stack = all(column).map(([id, box]) => {
    const it = $(id);
    return { id, high: it.classList.contains("folded") ? box.height : it.scrollHeight + it.offsetHeight - it.clientHeight };
  });
  let extra = stack.reduce((sum, { high }) => sum + high + gap, from - gap) - floor(0, left);
  for (const least of [{ lobby: HEAD_ONLY, clue: 170, todo: 170 }, { lobby: HEAD_ONLY, clue: HEAD_ONLY, todo: HEAD_ONLY }]) {
    for (const id of ["lobby", "clue", "todo"]) {
      const it = stack.find((s) => s.id === id);
      const cut = it ? Math.max(0, Math.min(extra, it.high - least[id])) : 0;
      if (cut) it.high -= cut;
      extra -= cut;
    }
  }
  let at = from;
  for (const { id, high } of stack) {
    set(id, "top", at + "px");
    set(id, "maxHeight", Math.ceil(high) + "px");
    at += high + gap;
  }
  // The emotes and the Collection Log go over the chat.
  $("game").style.setProperty("--chat-high", (!$("meeting").contains($("chat")) && boxOf($("chat")) ? boxOf($("chat")).height + 10 : 0) + "px");
}
const watchPanels = new ResizeObserver(arrange);
for (const id of ["todo", "clue", "lobby", "corner", "settings", "chat", "handy", "emotes", "map-pick", "goal", "boss", "alarm", "place", "actions", "visitor", "door"]) watchPanels.observe($(id));
addEventListener("resize", arrange);
