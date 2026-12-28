"use strict";
const $ = (id) => document.getElementById(id);
// The things you do, and the tasks on your list, which take one or two of them.
const ACTIVITY_NAMES = {
  cooking: "Cook the fish",
  mining: "Mine ore",
  prayer: "Pray at the altar",
  fishing: "Catch fish",
  agility: "Cross the stones",
  woodcutting: "Chop a tree",
  firemaking: "Light the brazier",
  smithing: "Hammer the sword",
  herbs: "Pick herbs",
  potion: "Mix the potions",
  attack: "Spar with the dummy",
  strength: "Smash the boulder",
  defence: "Block the knight",
  hitpoints: "Heal the patients",
  ranged: "Shoot the target",
  magic: "Cast the spells",
  runecraft: "Match the runes",
  construction: "Build the raft",
  thieving: "Pick the lock",
  crafting: "Stitch the cape",
  fletching: "Fletch arrows",
  slayer: "Slay monsters",
  hunter: "Trap chinchompas",
  sailing: "Sail the raft",
};
const TASK_NAMES = {
  prayer: "Pray at the altar",
  agility: "Cross the stones",
  brazier: "Light the brazier",
  supper: "Make a fish supper",
  sword: "Forge a sword",
  brew: "Brew potions",
  defence: "Block the knight",
  hitpoints: "Heal the patients",
  thieving: "Pick the lock",
  slayer: "Slay monsters",
  guild: "Train at the guild",
  arrows: "Archery practice",
  spells: "Learn some magic",
  cape: "Make a fur cape",
  raft: "Launch a raft",
};
// Map letters
const ACTIVITY_OBJECTS = {
  R: "cooking",
  O: "mining",
  A: "prayer",
  F: "fishing",
  L: "agility",
  W: "woodcutting",
  Z: "firemaking",
  V: "smithing",
  H: "herbs",
  M: "potion",
  D: "attack",
  S: "strength",
  K: "defence",
  "+": "hitpoints",
  I: "ranged",
  Y: "magic",
  U: "runecraft",
  J: "construction",
  i: "thieving",
  c: "crafting",
  E: "fletching",
  X: "slayer",
  j: "hunter",
  N: "sailing",
};
const MINI = 4; // Minimap pixels per tile

// What clicking each thing does, as the text by the mouse puts it
const ACTIVITY_VERBS = {
  cooking: ["Cook-at", "Range"],
  mining: ["Mine", "Rocks"],
  prayer: ["Pray-at", "Altar"],
  fishing: ["Fish", "Fishing spot"],
  agility: ["Cross", "Stepping stones"],
  woodcutting: ["Chop down", "Tree"],
  firemaking: ["Light", "Brazier"],
  smithing: ["Smith", "Anvil"],
  herbs: ["Pick", "Herbs"],
  potion: ["Mix potions", "Cauldron"],
  attack: ["Attack", "Dummy"],
  strength: ["Smash", "Boulder"],
  defence: ["Spar-with", "Suit of armour"],
  hitpoints: ["Heal", "Patient"],
  ranged: ["Shoot-at", "Target"],
  magic: ["Read", "Spell book"],
  runecraft: ["Craft-rune", "Standing stone"],
  construction: ["Build", "Saw bench"],
  thieving: ["Steal-from", "Market stall"],
  crafting: ["Stitch", "Crafting table"],
  fletching: ["Fletch", "Fletching table"],
  slayer: ["Slay", "Gargoyle"],
  hunter: ["Set", "Box trap"],
  sailing: ["Board", "Raft"],
};
const TRAPDOOR_LETTERS = "xyzuvw"; // On the map
const BELL_LETTER = "G";
const TABLE_LETTER = "a";
const POOL_LETTER = "e";
const ORB_LETTER = "g";
const BANK_LETTER = "B";
const DUMMY_LETTER = "h";
const TAKEN_OVER = 4001; // As in server.py
const UPDATING = 4002; // The server is stopping, usually for a new version

let socket = null;
let game = null; // Set while in a lobby

// ---------- Menu ----------

function showMenu(message) {
  game = null;
  $("game").hidden = true;
  $("menu").hidden = false;
  $("menu-message").textContent = message;
  for (const id of ["designer", "skills", "loadout"]) if ($(id).open) $(id).close();
  showMe();
  startTitle();
}

// The key to your place in a lobby, for coming back after losing connection or
// refreshing. It is kept per tab, so two tabs can be two players.
function keepSeat(seat) {
  if (seat) sessionStorage.setItem("seat", JSON.stringify(seat));
  else sessionStorage.removeItem("seat");
}
function mySeat() {
  try {
    return JSON.parse(sessionStorage.getItem("seat"));
  } catch {
    return null;
  }
}

const KEEP_TRYING = 60000; // As long as the server keeps your place
let lostAt = null; // When the connection was lost, while trying to get it back
function connect(request) {
  if (socket) return;
  if (!game) $("menu-message").textContent = request.type === "rejoin" ? "Getting you back in..." : "Connecting...";
  const ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/play");
  let refused = "";
  socket = ws;
  ws.addEventListener("open", () => ws.send(JSON.stringify(request)));
  ws.addEventListener("message", (event) => {
    if (socket !== ws) return;
    const message = JSON.parse(event.data);
    if (message.type === "welcome") {
      learnLog(message);
      keepProgress(message.progress, request.type !== "rejoin");
      enter(message);
      if (saved("loadout")) send({ type: "loadout", weapons: saved("loadout") });
    }
    else if (message.type === "state" && game) receive(message);
    else if (message.type === "unlocked") unlocked(message);
    else if (message.type === "notice" && $("skills").open) $("unlock-message").textContent = message.message;
    else if (message.type === "notice" && game) addChat({ name: null, text: message.message });
    else if (message.type === "error") {
      refused = message.message;
      ws.close();
    }
  });
  ws.addEventListener("close", (event) => {
    if (socket !== ws) return; // Already left
    socket = null;
    if (event.code === TAKEN_OVER) refused = "You are playing in another tab now.";
    if (event.code === UPDATING) {
      refused = "The game is restarting...";
      getUpdate();
    }
    if (refused) {
      lostAt = null;
      if (request.type === "rejoin" || game) keepSeat(null);
      if (request.type === "rejoin" && refused.startsWith("No lobby")) refused = "That lobby has closed.";
      showMenu(refused);
      return;
    }
    if (game) {
      lostAt ??= performance.now();
      if (performance.now() - lostAt < KEEP_TRYING) {
        $("lost").hidden = false;
        setTimeout(() => {
          if (lostAt !== null && mySeat()) connect({ type: "rejoin", ...mySeat() });
        }, 1500);
        return;
      }
    }
    const was = game;
    lostAt = null;
    showMenu(was ? "You lost connection to the lobby." : "Could not reach the server.");
  });
}

// Loads the new version once it answers. Lobbies do not outlive the old one.
const UPDATED = "The game just restarted, which closed every lobby. Create a new one to carry on.";
async function getUpdate() {
  for (let tries = 0; tries < 40; tries++) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    if (socket) return; // Already in a new lobby
    const answer = await fetch("/", { cache: "no-store" }).catch(() => null);
    if (!answer?.ok || socket) continue;
    sessionStorage.setItem("updated", "yes");
    location.replace("/");
    return;
  }
  $("menu-message").textContent = "Could not reach the server.";
}
if (sessionStorage.getItem("updated")) {
  sessionStorage.removeItem("updated");
  $("menu-message").textContent = UPDATED;
}

function send(message) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}

function myName() {
  const name = $("name").value;
  sessionStorage.setItem("name", name); // Per tab, so two tabs can be two players
  return name;
}

$("create").addEventListener("click", () => connect({ type: "create", name: myName(), outfit: saved("outfit"), gear: saved("gear"), titleColor: saved("titleColor"), packColor: saved("packColor"), crystalColor: saved("crystalColor"), progress: saved("collectionLog") }));
$("join-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if ($("code").value.trim()) connect({ type: "join", name: myName(), code: $("code").value, outfit: saved("outfit"), gear: saved("gear"), titleColor: saved("titleColor"), packColor: saved("packColor"), crystalColor: saved("crystalColor"), progress: saved("collectionLog") });
  else $("menu-message").textContent = "Enter a lobby code, or create a lobby.";
});
$("name").value = sessionStorage.getItem("name") || "";
// Invite links end in ?lobby=CODE. Older ones ended in #CODE.
const invited = (new URLSearchParams(location.search).get("lobby") ?? location.hash.slice(1)).slice(0, 4).toUpperCase();
$("code").value = invited;
// Outfits are remembered between visits. Not every browser allows it.
function saved(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? undefined;
  } catch {
    return undefined;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // It still works for this visit.
  }
}

// Everybody's Collection Log was reset once, and with it what they had on. This
// goes with EDITION in progress.py, which is what turns down the old ones.
if (saved("edition") !== 2) {
  try {
    for (const key of ["progress", "collectionLog"]) localStorage.removeItem(key);
  } catch {
    // Nothing is saved then.
  }
  if (saved("gear")) save("gear", { weapon: null, shield: null, hat: null, cape: 0 });
  save("edition", 2);
}

// Capes used to be the last part of a custom outfit, and are now gear, beside
// the weapons and shields. Eye colours came after capes, so some have none.
if (!saved("gear")) {
  let cape = 0;
  for (const key of ["look", "outfit"]) {
    const old = saved(key);
    if (!Array.isArray(old) || old.length < LOOK.length - 1) continue;
    const look = old.slice(0, LOOK.length - 1);
    const last = old.length > LOOK.length - 1 ? old.at(-1) : 0;
    save(key, [...look, old.length > LOOK.length ? old[LOOK.length - 1] : 0]);
    if (key === "outfit" && typeof last === "number") cape = last;
  }
  save("gear", { weapon: null, shield: null, hat: null, cape });
}

// How many tasks of each skill you have finished, as signed by the server.
// The numbers can be read here, but not changed: it checks them when you join.
const SKILLS = CAPE_NAMES.slice(1, CAPE_NAMES.indexOf("Max Cape")); // After them come the Max, Fire, Achievement and Quest Capes, and those in GOD_CAPES in progress.py.
let tasksForCape = 3; // As in progress.py, until the server says
let winsForCape = 1;
let progressKept = true;
let questWeapons = []; // The keys of those that earn the Quest Cape
let items = {}; // What can be wielded, from progress.py
let lockedEmotes = {}; // The emotes that have to be unlocked, and how
let efforts = { items: {}, titles: {}, capes: [] }; // About how hard each thing is to get, to sort them by
let godCapes = {}; // Which counts each of the gods' capes takes, likewise
let titles = {}; // What can be shown after a name, likewise
let stats = ["wins"]; // What else is counted, in the order that comes after the skills
function learnLog(log) {
  ({ tasksForCape, winsForCape, questWeapons, items, titles, godCapes, stats, efforts, emotes: lockedEmotes, progressKept } = log);
}
function myProgress() {
  const counts = String(saved("collectionLog") ?? "").split(":")[0].split(".").map(Number);
  return [...SKILLS, ...stats].map((_, i) => counts[i] || 0);
}
const myPackColor = () => (game ? game.state.roster.find((r) => r.id === game.id)?.packColor : saved("packColor")) ?? PACK_COLOR;
const myCrystalColor = () => (game ? game.state.roster.find((r) => r.id === game.id)?.crystalColor : saved("crystalColor")) ?? CRYSTAL_COLOR;
const myGear = () => (game ? game.state.roster.find((r) => r.id === game.id)?.gear : saved("gear"));
function titleProgress(key) {
  const { stat, needed } = titles[key];
  const counts = myProgress();
  const done = stat === "tasks" ? counts.slice(0, SKILLS.length).reduce((a, b) => a + b, 0) : counts[SKILLS.length + stats.indexOf(stat)];
  return [Math.min(done, needed), needed];
}
// What goes after someone's name, or "", from their part of the roster
const titleOf = ({ gear }) => (titles[gear?.title] ? " " + titles[gear.title].name : "");
function itemProgress(key) {
  const { stat, needed, also } = items[key];
  if (also) {
    // Whichever of the two is nearer
    const [one, other] = [items[key], also].map((way) => [Math.min(myProgress()[SKILLS.length + stats.indexOf(way.stat)] || 0, way.needed), way.needed]);
    return other[0] / other[1] > one[0] / one[1] || !one[0] ? other : one;
  }
  if (stat === "everyBoss") {
    const slain = stats.filter((one) => one.endsWith("Slain"));
    return [slain.reduce((sum, one) => sum + Math.min(myProgress()[SKILLS.length + stats.indexOf(one)], needed), 0), needed * slain.length];
  }
  const skill = SKILLS.findIndex((name) => name.toLowerCase() === stat); // Some take tasks of one skill.
  return [Math.min(myProgress()[skill < 0 ? SKILLS.length + stats.indexOf(stat) : skill], needed), needed];
}
// Another tab may have got further, so only the server's first word can go down.
function keepProgress(token, always) {
  const total = (text) => String(text ?? "").split(":")[0].split(".").reduce((sum, n) => sum + Number(n), 0);
  if (always || total(token) > total(saved("collectionLog"))) save("collectionLog", token);
}
// By its number, where 0 is none
function capeProgress(cape) {
  const counts = myProgress().slice(0, SKILLS.length);
  const wins = myProgress()[SKILLS.length];
  const god = godCapes[CAPE_NAMES[cape]];
  if (god) {
    const have = (stat) => myProgress()[stats.includes(stat) ? SKILLS.length + stats.indexOf(stat) : SKILLS.findIndex((name) => name.toLowerCase() === stat)] || 0;
    const each = Object.entries(god.needed).map(([stat, needed]) => [Math.min(have(stat), needed), needed]);
    return each.reduce(([done, all], [n, needed]) => [done + n, all + needed], [0, 0]);
  }
  if (cape === SKILLS.length + 4) return [questWeapons.filter((key) => itemProgress(key)[0] >= itemProgress(key)[1]).length, questWeapons.length];
  if (cape > SKILLS.length + 2) return [Math.min(1, myProgress()[SKILLS.length + stats.indexOf("diaries")] || 0), 1];
  if (cape === SKILLS.length + 2) return [Math.min(wins, winsForCape), winsForCape];
  if (cape === SKILLS.length + 1) return [counts.filter((n) => n >= tasksForCape).length, SKILLS.length];
  return cape ? [Math.min(counts[cape - 1], tasksForCape), tasksForCape] : [0, 0];
}
const hasCape = (cape) => capeProgress(cape)[0] >= capeProgress(cape)[1];

// Codes that unlock things. In a lobby the server has to know about it too, and from the
// menu it takes a connection of its own.
$("unlock-form").addEventListener("submit", (event) => {
  event.preventDefault();
  tryCode(false);
});
$("unlock-yes").addEventListener("click", () => tryCode(true));
$("unlock-no").addEventListener("click", () => {
  $("unlock-sure").hidden = true;
  $("unlock-message").textContent = "";
});
$("unlock-code").addEventListener("input", () => ($("unlock-sure").hidden = true));
function tryCode(sure) {
  const request = { type: "unlock", code: $("unlock-code").value, progress: saved("collectionLog"), sure };
  $("unlock-sure").hidden = true;
  if (!request.code.trim()) return;
  $("unlock-message").textContent = "Checking...";
  if (game) {
    if (socket?.readyState === WebSocket.OPEN) send(request);
    else $("unlock-message").textContent = "Could not reach the server.";
    return;
  }
  const ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/play");
  let answered = false;
  ws.addEventListener("open", () => ws.send(JSON.stringify(request)));
  ws.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    answered = true;
    if (message.type === "unlocked") unlocked(message);
    else $("unlock-message").textContent = message.message;
    ws.close();
  });
  ws.addEventListener("close", () => {
    if (!answered) $("unlock-message").textContent = "Could not reach the server.";
  });
}
function unlocked({ progress: token, what }) {
  if (what === "reset") {
    $("unlock-sure").hidden = Boolean(token);
    $("unlock-message").textContent = token ? "" : "Are you sure?";
    if (!token) return;
    keepProgress(token, true);
    if (!game) save("gear", { weapon: null, shield: null, hat: null, cape: 0 });
    listSkills();
    $("unlock-code").value = "";
    return;
  }
  if (token) {
    keepProgress(token);
    listSkills();
    $("unlock-code").value = "";
  }
  const won = {
    claws: "You have unlocked the Dragon claws and the title \"the Emo\"! Put them on at the bank.",
    megas: "You have unlocked the Scythe of vitur, Tumeken's shadow, Twisted bow and title \"the Rat\"! Put them on at the bank.",
    greataxe: "You have unlocked Dharok's greataxe and the title \"the Spoon\"! Put them on at the bank.",
    diaries: "You have unlocked the Achievement Cape! Put it on at the bank.",
    goblin: "You have unlocked the Goblin mask and the title \"the Mind Goblin\"! Put them on at the bank.",
    everything: "Everything is unlocked! Put it on at the bank.",
  };
  $("unlock-message").textContent = token ? won[what] : "That is not the code.";
}

async function showSkills() {
  if (!Object.keys(items).length) await fetch("log").then((reply) => reply.json()).then(learnLog).catch(() => null); // Not told yet, on the menu
  $("unlock-code").value = "";
  $("unlock-sure").hidden = true;
  $("unlock-message").textContent = "";
  $("skills-help").textContent = progressKept
    ? "Finish " + tasksForCape + " tasks of a skill to earn its cape. Practising in the lobby doesn't count. Put on what you have at the bank. Your log is saved in this browser."
    : "The server isn't saving progress at the moment, so it will be lost when the game restarts.";
  $("log-note").textContent = "Click anything to see how to get it.";
  listSkills();
  $("skills").showModal();
  $("skills").scrollTop = 0; // Opening it moves down to the button.
}
function listSkills() {
  // From easy to hard within each kind
  const effort = ({ slot, item }) => (slot === "cape" ? efforts.capes[item - 1] : efforts[slot === "title" ? "titles" : "items"][item]);
  const all = vaultItems().sort((a, b) => effort(a) - effort(b));
  const have = all.filter(({ locked }) => !locked).length;
  $("skills-count").textContent = have + " / " + all.length;
  $("skills-count").className = have === all.length ? "all" : have ? "some" : "";
  fillSlots("log", all, ({ name, locked, how, picture, far }) => {
    const about = name + ". " + (locked ? "To unlock: " : "Unlocked: ") + how + ".";
    const button = slotButton(name, picture, locked, about, far);
    button.addEventListener("click", () => {
      $("log-note").textContent = about;
      for (const other of document.querySelectorAll("#log-items button")) other.setAttribute("aria-pressed", String(other === button));
    });
    return button;
  });
  $("skill-list").replaceChildren(
    ...CAPE_NAMES.slice(1, SKILLS.length + 1).map((name, i) => {
      const [done, needed] = capeProgress(i + 1);
      const row = document.createElement("li");
      const icon = newCanvas(32, 32);
      show(icon, capePicture(CAPES[name]));
      const text = document.createElement("div");
      const count = document.createElement("small");
      count.textContent = done >= needed ? "Cape earned!" : done + " / " + needed;
      const bar = document.createElement("div");
      bar.className = "bar";
      bar.append(document.createElement("i"));
      bar.firstChild.style.width = (100 * done) / needed + "%";
      text.append(name, count, bar);
      row.append(icon, text);
      if (done >= needed) row.className = "earned";
      return row;
    }),
  );
}
$("skills-menu").addEventListener("click", showSkills);
$("skills-button").addEventListener("click", showSkills);
$("skills-close").addEventListener("click", () => $("skills").close());

function isLook(look) {
  return Array.isArray(look) && look.length === LOOK.length && LOOK.every(({ options }, i) => options[look[i]] !== undefined || (options[0][0] === "#" && /^#[0-9a-f]{6}$/.test(look[i])));
}

// Most portraits are 40 by 56, with the person here.
const VIEW_LEFT = 4;
const VIEW_TOP = 8;
function paint(canvas, outfit, dir = "down") {
  const c = canvas.getContext("2d");
  c.clearRect(0, 0, canvas.width, canvas.height);
  drawPerson(c, spriteOf(outfit, dir), (canvas.width - 32) / 2, canvas.height - 48);
}

function showMe() {
  const outfit = saved("outfit");
  paint($("me-view"), dress(isLook(outfit) || OUTFITS[outfit] ? outfit : 0, { ...myGear(), packColor: myPackColor(), crystalColor: myCrystalColor() }));
}

let titleRunning = false;
function startTitle() {
  if (titleRunning) return;
  titleRunning = true;
  requestAnimationFrame(playTitle);
}
function playTitle(now) {
  titleRunning = !$("menu").hidden;
  if (!titleRunning) return;
  const canvas = $("title-view");
  const ratio = devicePixelRatio || 1;
  canvas.width = Math.round(innerWidth * ratio);
  canvas.height = Math.round(innerHeight * ratio);
  drawTitle(canvas, matchMedia("(prefers-reduced-motion: reduce)").matches ? 5 : now / 1000);
  requestAnimationFrame(playTitle);
}
showMe();
startTitle();

// What is new, from the commit messages: see log_changes.py. Fetched when first opened.
$("changes").addEventListener("toggle", async () => {
  if (!$("changes").open || $("change-list").children.length) return;
  let changes;
  try {
    const reply = await fetch("static/changes.json");
    if (!reply.ok) throw new Error(reply.status);
    changes = await reply.json();
  } catch {
    changes = [["", "Couldn't load the changes. Close this and open it to try again."]];
    setTimeout(() => $("changes").addEventListener("toggle", () => $("change-list").replaceChildren(), { once: true }));
  }
  let last = null;
  $("change-list").replaceChildren(
    ...changes.flatMap(([day, text]) => {
      const item = document.createElement("li");
      item.textContent = text;
      if (!day || day === last) return [item];
      last = day;
      const heading = document.createElement("li");
      heading.className = "day";
      heading.textContent = new Date(day + "T12:00").toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
      return [heading, item];
    }),
  );
});

// ---------- Character design ----------

const TURNS = ["down", "right", "up", "left"];
// The colours of their title, of Ava's assembler and of crystal armour are picked along with their outfit, but are not part of it.
const TITLE_COLORS = ["#ff981f", "#ffffff", "#00ffff", "#4dff4d", "#8fc8ff", "#cf9bff", "#ff8ad8", "#ff5a46", "#ffc24f", "#c8ccd4"];
const PACK_COLORS = [PACK_COLOR, "#c0392b", "#4f8f3c", "#e0b83a", "#8e44ad", "#f2efe6", "#3b3b44", "#e67e22", "#e77fb0", "#8b8b98"];
// As it comes, and then as each clan of elves has it
const CRYSTAL_COLORS = [CRYSTAL_COLOR, "#3f6fa8", "#5f9a63", "#bfb355", "#9c3a36", "#2c2b2d", "#b3a6a4", "#7f4f86", "#e67e22", "#e77fb0"];
const PARTS = [...LOOK, { key: "titleColor", label: "Title", options: TITLE_COLORS }, { key: "packColor", label: "Assembler", options: PACK_COLORS }, { key: "crystalColor", label: "Crystal", options: CRYSTAL_COLORS }];
const PACK_PART = LOOK.length + 1;
const CRYSTAL_PART = LOOK.length + 2;
const design = { look: null, turn: 0, part: 10, hsv: [0, 0, 1] }; // part: whose colour the wheel changes

function wear(outfit) {
  save("outfit", outfit);
  if (game) send({ type: "wear", outfit });
  else showMe();
}

const designed = () => dress(design.look, { ...myGear(), packColor: partColor(PACK_PART), crystalColor: partColor(CRYSTAL_PART) });
// The assembler and crystal armour only have a colour to pick while they are on.
function hasPart(i) {
  const { cape, hat, body } = myGear() ?? {};
  if (i === PACK_PART) return Boolean(CAPES[CAPE_NAMES[cape]]?.pack);
  if (i === CRYSTAL_PART) return Boolean(GEAR[hat]?.dyed || GEAR[body]?.dyed);
  return true;
}
function pickPart(i) {
  if (i === PACK_PART && design.part !== i) design.turn = 2; // To see it
  if (i === CRYSTAL_PART && design.part !== i) design.turn = 0;
  design.part = i;
}

function showDesign() {
  paint($("model-view"), designed(), TURNS[design.turn]);
  for (const row of document.querySelectorAll("#designer .part")) {
    const i = Number(row.dataset.part);
    row.hidden = !hasPart(i);
    const option = PARTS[i].options[design.look[i]] ?? design.look[i];
    if (option.startsWith("#")) {
      row.querySelector("i").style.background = option;
      row.querySelector(".pick").setAttribute("aria-pressed", String(i === design.part));
    }
    else row.querySelector("small").textContent = option;
  }
  const mine = document.createElement("span");
  mine.textContent = titleOf({ gear: myGear() }) || " the Detective";
  mine.style.color = titleColor();
  $("model-title").replaceChildren((game?.state.roster.find((r) => r.id === game.id).name ?? $("name").value.trim()) || "You", mine);
  showWheel();
}

// Hue in degrees, then strength and brightness from 0 to 1
function hsvToHex([h, s, v]) {
  const at = (n) => {
    const k = (n + h / 60) % 6;
    return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))));
  };
  return "#" + [5, 3, 1].map((n) => at(n).toString(16).padStart(2, "0")).join("");
}
function hexToHsv(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const v = Math.max(r, g, b);
  const d = v - Math.min(r, g, b);
  const h = !d ? 0 : v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, v ? d / v : 0, v];
}

const partColor = (part = design.part) => PARTS[part].options[design.look[part]] ?? design.look[part];
const titleColor = () => partColor(LOOK.length);

function showWheel() {
  // Black and grey have no hue, so only read it back when the colour changed elsewhere.
  if (hsvToHex(design.hsv) !== partColor()) design.hsv = hexToHsv(partColor());
  const [h, s, v] = design.hsv;
  const wheel = $("wheel");
  const c = wheel.getContext("2d");
  const half = wheel.width / 2;
  if (wheel.dataset.bright !== String(v)) {
    wheel.dataset.bright = v;
    const image = c.createImageData(wheel.width, wheel.height);
    for (let y = 0; y < wheel.height; y++) {
      for (let x = 0; x < wheel.width; x++) {
        const [dx, dy] = [x + 0.5 - half, y + 0.5 - half];
        const far = Math.hypot(dx, dy) / (half - 2);
        if (far > 1) continue;
        const hex = hsvToHex([((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360, far, v]);
        image.data.set([1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).concat(255), (y * wheel.width + x) * 4);
      }
    }
    showWheel.image = image;
  }
  c.putImageData(showWheel.image, 0, 0);
  const angle = (h * Math.PI) / 180;
  for (const [color, wide] of [["#000", 4], ["#fff", 2]]) {
    c.beginPath();
    c.arc(half + Math.cos(angle) * s * (half - 2), half + Math.sin(angle) * s * (half - 2), 6, 0, 7);
    c.strokeStyle = color;
    c.lineWidth = wide;
    c.stroke();
  }
  const name = PARTS[design.part].label + " colour";
  $("picker-name").textContent = name;
  wheel.setAttribute("aria-label", name);
  wheel.setAttribute("aria-valuenow", Math.round(h) % 360);
  wheel.setAttribute("aria-valuetext", partColor());
  $("bright").value = Math.round(v * 100);
}

function mix(h, s, v) {
  design.hsv = [(h + 360) % 360, Math.max(0, Math.min(1, s)), v];
  design.look[design.part] = hsvToHex(design.hsv);
  showDesign();
}
function pickFromWheel(event) {
  const { left, top, width } = $("wheel").getBoundingClientRect();
  const [dx, dy] = [event.clientX - left - width / 2, event.clientY - top - width / 2];
  const [, , v] = design.hsv;
  // On black every colour looks the same, so light it up first.
  mix((Math.atan2(dy, dx) * 180) / Math.PI, Math.hypot(dx, dy) / (width / 2 - 2), v < 0.1 ? 1 : v);
}
$("wheel").addEventListener("pointerdown", (event) => {
  if (event.button) return;
  $("wheel").setPointerCapture(event.pointerId);
  pickFromWheel(event);
});
$("wheel").addEventListener("pointermove", (event) => {
  if ($("wheel").hasPointerCapture(event.pointerId)) pickFromWheel(event);
});
$("wheel").addEventListener("keydown", (event) => {
  const [dh, ds] = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] }[event.key] ?? [];
  if (dh === undefined) return;
  event.preventDefault();
  mix(design.hsv[0] + dh, design.hsv[1] + ds, design.hsv[2]);
});
$("bright").addEventListener("input", () => mix(design.hsv[0], design.hsv[1], $("bright").value / 100));

PARTS.forEach(({ label, options }, i) => {
  const row = document.createElement("div");
  row.className = "part";
  row.dataset.part = i;
  const isColor = options[0].startsWith("#");
  const what = label + (isColor ? " colour" : "");
  const arrow = (text, step, name) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.setAttribute("aria-label", name + " " + what.toLowerCase());
    button.addEventListener("click", () => {
      // From a colour of their own, on to the first or last of the usual ones
      const now = typeof design.look[i] === "string" ? (step > 0 ? -1 : options.length) : design.look[i];
      design.look[i] = (now + step + options.length) % options.length;
      if (isColor) pickPart(i);
      showDesign();
    });
    return button;
  };
  const middle = document.createElement(isColor ? "button" : "div");
  middle.append(label, document.createElement(isColor ? "i" : "small"));
  if (isColor) {
    middle.type = "button";
    middle.className = "pick";
    middle.title = "Change with the wheel";
    middle.addEventListener("click", () => {
      pickPart(i);
      showDesign();
    });
  }
  row.append(arrow("<", -1, "Previous"), middle, arrow(">", 1, "Next"));
  $(isColor ? "colors" : "styles").append(row);
});

// Keeps the particles moving while the designer is open
function playDesign(now) {
  if (!$("designer").open) return;
  paint($("model-view"), designed(), TURNS[design.turn]);
  drawParticles($("model-view").getContext("2d"), designed(), TURNS[design.turn], now / 1000, VIEW_LEFT, VIEW_TOP, 1);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) requestAnimationFrame(playDesign);
}
function openDesigner() {
  const last = saved("look");
  design.look = isLook(last) ? [...last] : LOOK.map(() => 0);
  for (const { key, options } of PARTS.slice(LOOK.length)) {
    const color = saved(key) ?? options[0];
    design.look.push(options.includes(color) ? options.indexOf(color) : color);
  }
  if (design.part >= PACK_PART) design.part = 10;
  design.before = JSON.stringify(design.look);
  design.turn = 0;
  showDesign();
  $("designer").showModal();
  requestAnimationFrame(playDesign);
}
$("design").addEventListener("click", openDesigner);
$("design-menu").addEventListener("click", openDesigner);
$("turn-left").addEventListener("click", () => {
  design.turn = (design.turn + 3) % 4;
  showDesign();
});
$("turn-right").addEventListener("click", () => {
  design.turn = (design.turn + 1) % 4;
  showDesign();
});
$("shuffle").addEventListener("click", () => {
  design.look = [...LOOK.map(({ options }) => Math.floor(Math.random() * options.length)), ...design.look.slice(LOOK.length)];
  showDesign();
});
$("designer-cancel").addEventListener("click", () => $("designer").close());
$("designer-confirm").addEventListener("click", () => {
  const look = design.look.slice(0, LOOK.length);
  const before = JSON.parse(design.before);
  const dyed = JSON.stringify(design.look.slice(LOOK.length)) !== JSON.stringify(before.slice(LOOK.length));
  PARTS.slice(LOOK.length).forEach(({ key }, i) => {
    const color = partColor(LOOK.length + i);
    save(key, color);
    if (game) send({ type: key, color });
  });
  if (!game) showMe();
  // Someone in a ready-made outfit can change only these colours.
  if (!dyed || JSON.stringify(look) !== JSON.stringify(before.slice(0, LOOK.length))) {
    save("look", look);
    wear(look);
  }
  $("designer").close();
});

// ---------- Lobby ----------

// Everything about a map: what the server sent, and the pictures drawn from it
function readMap({ map, buildings, doors }) {
  const tall = [];
  const stations = [];
  const pools = [];
  map.objects.forEach((row, y) =>
    [...row].forEach((kind, x) => {
      if (ACTIVITY_OBJECTS[kind]) stations.push({ x, y, high: Boolean(tallSprites[kind]), kind: ACTIVITY_OBJECTS[kind] });
      if (kind === POOL_LETTER) pools.push({ x, y });
      if (tallSprites[kind]) tall.push({ x, y, sprite: tallSpriteOf(map, kind) });
    }),
  );
  $("minimap").width = MINI * 64;
  $("minimap").height = MINI * 48;
  return {
    map,
    buildings: buildings.map((b) => ({ ...b, roof: drawRoof(b, doors[b.name] ?? []), shown: 0 })),
    doors, // The ways into each place that can be teleblocked
    tall,
    stations,
    pools,
    width: map.floor[0].length,
    height: map.floor.length,
    area: null, // The part of it you are in, from partOf
    lights: null, // What glows at night, found the first time it falls
    ground: drawGround(map),
    minimap: drawMinimap(map, MINI),
    world: null, // The world map's picture, drawn when it is opened
  };
}

// The Barrows has its crypts and tunnels on the same map, and you only see the
// part you are in. Other maps are all one part. mini: how the minimap shows it
function partOf(map, x, y) {
  const parts = map.barrows?.areas ?? [[0, 0, map.floor[0].length, map.floor.length]];
  const [left, top, width, height] = parts.find(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h) ?? parts[0];
  const across = Math.max(width, (height * 4) / 3); // Tiles across the minimap, which is four by three
  const mini = { tile: (MINI * 64) / across, left: left - (across - width) / 2, top: top - ((across * 3) / 4 - height) / 2, across };
  return { left, top, width, height, mini };
}
const inPart = ({ left, top, width, height }, x, y) => x > left - 1 && x < left + width && y > top - 1 && y < top + height;

function enter({ code, id, key, tickMs, place, settings, state }) {
  const drawing = Boolean(game); // Back after losing connection
  lostAt = null;
  $("lost").hidden = true;
  keepSeat({ code, key });
  game = {
    code,
    id,
    tickMs,
    ...readMap(place),
    choosing: false, // Picking a place to teleblock
    settings, // Every setting and its choices
    players: new Map(),
    visitors: new Map(), // Random events you can see, by whose they are
    specs: [], // Special attacks you saw land lately
    splashes: [], // Ice barrages you saw miss lately
    deaths: new Map(), // When you saw each player die, by id
    you: state.you,
    mark: null, // The last click: { x, y, at, color }
    aim: null, // The tile last clicked, until the server answers
    eye: null, // The tile the camera is over, which trails behind you
    state,
    shown: {}, // What the panels last showed, so they only change when needed
  };
  $("chat-log").replaceChildren();
  history.replaceState(null, "", "/?lobby=" + code); // The address now invites others
  $("lobby-code").textContent = code;
  $("copy").textContent = "Copy invite link";
  $("menu").hidden = true;
  $("menu-message").textContent = "";
  $("game").hidden = false;
  receive({ ...state, chat: [] });
  if (!drawing) requestAnimationFrame(draw);
}

// Picks up someone's emote from the server, part-way through if need be
function startEmote(player, emote, now) {
  if (!emote) {
    player.emote = null;
    return;
  }
  const start = now - emote.ticks * game.tickMs;
  // The same one carries on, so that a late tick does not make it jump.
  if (player.emote?.kind === emote.kind && Math.abs(player.emote.start - start) < game.tickMs) return;
  player.emote = { kind: emote.kind, start };
  if (emote.ticks > 1 || emote.kind === "barrage" || emote.kind in SPEC_HITS) return; // Those have sounds of their own.
  const name = emote.kind === "cape" ? "capeEmote" : emote.kind === "clap" || emote.kind === "cheer" ? "clap" : emote.kind === "dig" ? "dig" : emote.kind === "energy" ? "energy" : "emote";
  const me = game.state.players.find((p) => p.id === game.id);
  sound.play(name, player.id === game.id ? 1 : 0.6 * nearness(name, player.route.at(-1), me));
}

function receive(state) {
  const now = clock(performance.now());
  if (state.place) {
    // The host changed the map.
    Object.assign(game, readMap(state.place), { eye: null, aim: null, mark: null, shown: {} });
    game.players.clear();
  }
  const mine = state.players.find((p) => p.id === game.id);
  // What they fought with stays in their hands until the last kill has been shown.
  const ended = state.phase === "over";
  if (ended && game.state?.phase !== "over") game.lastGear = new Map(game.state?.roster.map((r) => [r.id, r.gear]));
  const lingering = ended && (game.state?.phase === "play" || holding());
  const middle = holding() && ended ? game.lastKill : mine;
  if (!game.area || !inPart(game.area, middle.x, middle.y)) {
    Object.assign(game, { area: partOf(game.map, middle.x, middle.y), world: null });
    if (!$("world").hidden) showWorld(false);
  }
  for (const entry of state.roster) {
    entry.worn = entry.outfit; // Without gear, as picked from the wardrobe
    entry.outfit = dress(entry.outfit, { ...((lingering && game.lastGear.get(entry.id)) || entry.gear), packColor: entry.packColor, crystalColor: entry.crystalColor });
    if (entry.id === game.id && JSON.stringify(entry.gear) !== JSON.stringify(saved("gear"))) save("gear", entry.gear);
  }
  const seen = new Set();
  const roster = new Map(state.roster.map((r) => [r.id, r]));
  for (const data of state.players) {
    seen.add(data.id);
    let player = game.players.get(data.id);
    const { outfit, name, imposter, gear, titleColor } = roster.get(data.id);
    // Someone new, or sent back to the bank, appears in place.
    if (!player || Math.hypot(position(player, now).x - data.x, position(player, now).y - data.y) > 5) {
      player = { id: data.id, route: [[data.x, data.y]], start: now, dir: "down" };
      game.players.set(data.id, player);
      Object.assign(player, { outfit, name, imposter, gear, titleColor, ghost: data.ghost, prayer: data.prayer });
      player.frozenAt = data.frozen ? now : null;
      startEmote(player, data.emote, now);
      continue;
    }
    Object.assign(player, { outfit, name, imposter, gear, titleColor, ghost: data.ghost, prayer: data.prayer });
    player.frozenAt = data.frozen ? (player.frozenAt ?? now) : null;
    startEmote(player, data.emote, now);
    if (data.facing) player.dir = data.facing[0] ? (data.facing[0] > 0 ? "right" : "left") : data.facing[1] < 0 ? "up" : "down";
    if (data.steps.length && !state.arena) player.strike = null; // Off before it was done
    if (data.swung && !state.arena) strikeWith(player, state, now);
    // Walk on from wherever the player is drawn right now, so an early or
    // late tick never makes anyone jump.
    const here = position(player, now);
    const steps = data.steps.length ? data.steps : [[data.x, data.y]];
    player.route = [[here.x, here.y], ...steps];
    player.start = now;
  }
  for (const id of game.players.keys()) if (!seen.has(id)) game.players.delete(id);

  const before = game.state;
  // Only deaths you see happen are acted out. Bodies you come across later
  // are gravestones already.
  for (const { id } of state.bodies) {
    const seenAlive = before.players.some((p) => p.id === id && !p.ghost);
    if (seenAlive && !before.bodies.some((b) => b.id === id)) game.deaths.set(id, now);
  }
  if (!state.bodies.length) game.deaths.clear();
  if (ended && before.phase === "play") for (const id of state.final) game.deaths.set(id, now);
  for (const { id, x, y, splash } of state.casts) {
    if (splash && !before.casts.some((c) => c.id === id)) game.splashes.push({ x, y, at: now });
  }
  game.splashes = game.splashes.filter(({ at }) => now - at < SPLASH_SHOWS * 1000);
  for (const { id, by, target, kind, hits, best, spot } of state.specs) {
    if (!state.arena && !spot && !before.specs.some((s) => s.id === id)) game.specs.push({ by, target, kind, hits, best, at: now });
  }
  game.specs = game.specs.filter(({ at }) => now - at < 2600);
  followBoss(state, before, now);
  followRace(state, before, now);
  followArena(state, before, now);
  followDummies(state, before, now);
  holdScene(state, before, now);
  if (state.progress) {
    keepProgress(state.progress);
    if ($("skills").open) listSkills();
  }
  const visitors = new Map(state.visitors.map((v) => [v.id, v]));
  for (const [id, v] of visitors) {
    const old = game.visitors.get(id);
    const from = old && position(old, now);
    const near = from && Math.hypot(from.x - v.x, from.y - v.y) < 4;
    visitors.set(id, { kind: v.kind, start: now, route: near ? [[from.x, from.y], [v.x, v.y]] : [[v.x, v.y]] });
  }
  game.visitors = visitors;
  game.heardAt = performance.now(); // When this tick got here
  if (state.weather?.flash && !before.weather?.flash) game.flashAt = performance.now();
  game.state = state;
  game.you = state.you;
  if (!$("emotes").hidden) {
    // It stays open, so it has to keep up with what they wear and unlock.
    const { outfit } = state.roster.find((r) => r.id === game.id);
    if (["meeting", "result"].includes(state.phase) || outfit !== showEmotes.outfit || saved("collectionLog") !== showEmotes.log) showEmotes(true);
  }
  if (state.you.goal) game.aim = null;
  $("run").setAttribute("aria-pressed", String(state.you.running));
  $("run-label").textContent = (state.you.running ? "Running: " : "Walking: ") + state.you.energy + "%";
  $("energy").style.width = state.you.energy + "%";
  $("run").classList.toggle("energised", state.you.energised);
  for (const line of state.chat) {
    addChat(line);
    // Shown over their head too, unless a meeting covers the map.
    const speaker = game.players.get(line.id);
    if (speaker && !["meeting", "result"].includes(state.phase)) speaker.said = { lines: wrap(line.text), at: now };
  }
  showLobby(state);
  showWardrobe(state);
  showMapPick(state);
  showSettings(state);
  showTaskList(state);
  showActions(state);
  showArena(state);
  showBossBar(state);
  showTask(state);
  showVisitor(state);
  showDoor(state);
  showPlan(state);
  showVitals(state);
  showVault(state);
  showMeeting(state);
  showBanner(state, before);
  showCut(state, before);
  showScene(state);
  showChat(state);
  playSounds(before, state);
  // Something else needs you.
  arrange();
  if (!$("world").hidden && (state.you.task || state.you.visitor || state.race?.you?.puzzle || state.phase !== before.phase)) showWorld(false);
}

// A blow in a real fight. With a weapon that has moves of its own, they act
// those out. How hard it hits has nothing to do with it.
function strikeWith(player, { boss, race }, now) {
  player.swungAt = now;
  const enemy = boss ?? race?.foes.find((f) => f.id === player.id);
  const weapon = player.outfit?.weapon;
  // The special ones look best on something that big.
  const kind = weapon in SPEC_HITS ? weapon : BASICS[weapon];
  player.strike = enemy && kind && !matchMedia("(prefers-reduced-motion: reduce)").matches ? { kind, start: now, x: enemy.x, y: enemy.y } : null;
}
const striking = (player, now) => (player.strike && now - player.strike.start < SPEC_SECONDS * 1000 ? player.strike : null);
// How long until a blow with their weapon lands, for showing the hit then
const landsAfter = (id, now) => {
  const strike = game.players.has(id) && striking(game.players.get(id), now);
  return strike ? MOVES[strike.kind].at(-1) * SPEC_SECONDS * 1000 : 0;
};

// Remembers when things about the King Black Dragon happened, to draw them.
function followBoss({ boss, players }, before, now) {
  if (!boss) {
    game.boss = null;
    return;
  }
  const same = before.boss && game.boss;
  // Coming back after losing connection, he has long landed.
  const it = same ? game.boss : { landed: before.boss ? -Infinity : now, flip: false, breath: null, hits: [], endedAt: null, attack: null, strikes: [], under: Boolean(boss.under), moved: before.boss ? -Infinity : now };
  if (boss.ending) it.endedAt ??= now;
  // Zulrah went under, or came back up.
  if (it.under !== boss.under) [it.under, it.moved] = [boss.under, now];
  const { breath } = boss;
  if (breath) {
    if (!it.breath || it.breath.x !== breath.x || it.breath.y !== breath.y || breath.ticks > it.breath.ticks) {
      it.breath = { ...breath, burstAt: null };
      if (breath.x !== boss.x) it.flip = breath.x > boss.x;
    }
    it.breath.ticks = breath.ticks;
    if (breath.ticks <= 0) it.breath.burstAt ??= now;
  } else if (it.breath && (it.breath.burstAt === null || now - it.breath.burstAt > 1300)) it.breath = null;
  // Jad's attack stays a moment after it has landed.
  const { attack } = boss;
  if (attack) {
    if (it.attack?.id !== attack.id) {
      it.attack = { id: attack.id, kind: attack.kind, landsAt: now + attack.ticks * game.tickMs, landed: false };
      const first = players.find((p) => attack.on.some(({ id }) => id === p.id) && p.x !== boss.x);
      if (first) it.flip = first.x > boss.x;
    }
    it.attack.on = attack.on.map(({ id }) => id);
    if (attack.ticks <= 0 && !it.attack.landed) {
      it.attack.landed = true;
      for (const { id, blocked } of attack.on) it.strikes.push({ id, blocked, at: now });
    }
  } else if (it.attack && !(it.attack.landed && now - it.attack.landsAt < 600)) it.attack = null;
  for (const { id, on, kind } of boss.hurts) {
    if (!it.strikes.some((s) => s.hurt === id)) it.strikes.push({ hurt: id, id: on, amount: kind === "venom" ? 20 : 41, color: { venom: "#3f8a1e", crystal: "#1f8c84", tornado: "#1f8c84" }[kind], at: now });
  }
  it.strikes = it.strikes.filter(({ at }) => now - at < 1200);
  for (const { id, amount, by } of boss.hits) {
    if (it.hits.some((h) => h.id === id)) continue;
    it.hits.push({ id, amount, at: now + landsAfter(by, now), dx: ((id * 37) % 60) - 30, dy: ((id * 23) % 34) - 17 });
  }
  it.hits = it.hits.filter(({ at }) => now - at < 1200);
  // Tornadoes glide from tile to tile.
  const storms = new Map();
  for (const { id, x, y } of boss.storms) {
    const was = it.storms?.get(id);
    const from = was && position(was, now);
    storms.set(id, { id, x, y, route: [from ? [from.x, from.y] : [x, y], [x, y]], start: now });
  }
  it.storms = storms;
  // Whoever hits him turns to face him.
  for (const { id, x, y, swung } of players) {
    if (!swung) continue;
    const [dx, dy] = [boss.x - x, boss.y - y];
    game.players.get(id).dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
  }
  game.boss = it;
}

// The brothers on their feet, and the latest hits in your own fight
function followRace({ race, players }, before, now) {
  const old = game.race ?? { foes: new Map(), hits: [] };
  if (!race) {
    game.race = null;
    return;
  }
  const foes = new Map();
  for (const foe of race.foes) {
    const was = old.foes.get(foe.id);
    const from = was?.key === foe.key && position(was, now);
    const near = from && Math.hypot(from.x - foe.x, from.y - foe.y) < 4;
    foes.set(foe.id, {
      ...foe,
      start: now,
      route: near ? [[from.x, from.y], [foe.x, foe.y]] : [[foe.x, foe.y]],
      came: near ? was.came : now,
      struckAt: foe.struck ? now : near ? was.struckAt : -Infinity,
    });
    // The two of them face each other.
    const player = game.players.get(foe.id);
    const them = players.find((p) => p.id === foe.id);
    if (player && them && !them.steps.length) player.dir = facing(foe.x - them.x, foe.y - them.y, player.dir);
  }
  const hits = old.hits.filter(({ at }) => now - at < 1600);
  for (const hit of race.you?.hits ?? []) {
    // A spell or a bolt takes a moment to arrive.
    const far = hit.on === "you" && ["Ahrim", "Karil"].includes(foes.get(game.id)?.key);
    if (!hits.some((h) => h.id === hit.id)) hits.push({ ...hit, at: now + (far ? SHOT_FLIES * 1000 : hit.on === "foe" ? landsAfter(game.id, now) : 0), dx: ((hit.id * 7) % 9) - 4 });
  }
  game.race = { foes, hits };
}
const facing = (dx, dy, otherwise) => (!dx && !dy ? otherwise : Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");

// Where to go next in a race: the mounds left to dig, or what to use where you are
function raceMarks() {
  const { race, phase } = game.state;
  const place = game.map.barrows;
  if (!race || !["lobby", "play"].includes(phase) || !(game.you.alive || race.hunt)) return [];
  const beaten = race.you?.beaten ?? [];
  const ready = beaten.length === 5; // Then the tunnel opens.
  const left = race.hunt
    ? [race.you?.found ?? (phase === "lobby" ? null : race.you?.route[beaten.length])].filter(Boolean) // Next on your route
    : Object.keys(BROTHERS).filter((key) => !beaten.includes(key) && (ready || race.you?.found !== key));
  const me = game.state.players.find((p) => p.id === game.id);
  const mark = ([x, y], high, wide = 0) => ({ x: x + wide, y, high, kind: x + "," + y });
  if (game.area.top === 0) return left.map((key) => mark([place.brothers[key].mound[0], place.brothers[key].mound[1] - 1])); // The bare earth on top
  const crypt = Object.keys(BROTHERS).find((key) => inPart(game.area, ...place.brothers[key].land));
  if (crypt) return race.foes.some((f) => f.id === game.id) ? [] : [left.includes(crypt) && phase === "play" ? mark(place.brothers[crypt].coffin[0], true, 0.5) : mark(place.brothers[crypt].stairs, true)];
  const room = game.map.rooms.find((r) => r.name === "Chest room");
  return !race.foes.some((f) => f.id === game.id) && me.x >= room.left && me.x <= room.right && me.y >= room.top && me.y <= room.bottom ? [mark(place.chest[0], true, 0.5)] : [];
}

// ---------- Panels ----------

// Runs the update only when the data behind a panel has changed. Rebuilding
// buttons every tick would lose clicks and keyboard focus.
function when(key, data, update) {
  const text = JSON.stringify(data);
  if (game.shown[key] === text) return;
  game.shown[key] = text;
  update();
}

function nameTag(entry, titled = false) {
  const swatch = document.createElement("i");
  swatch.style.background = colorOf(entry.outfit);
  const name = document.createElement("span");
  const more = entry.id === game.id ? " (you)" : entry.away ? " (reconnecting)" : entry.bot ? " (bot)" : entry.watching ? " (watching)" : "";
  name.append(entry.name);
  if (entry.imposter) name.className = "imposter";
  if (titled && titleOf(entry)) {
    const title = document.createElement("span");
    title.textContent = titleOf(entry);
    title.style.color = entry.titleColor;
    name.append(title);
  }
  name.append(more);
  return [swatch, name];
}

function showLobby(state) {
  const { phase, host, needed } = state;
  const people = state.roster.map(({ id, name, outfit, out, imposter, away, watching, bot, team, gear, titleColor }) => ({ id, name, outfit, out: out && !watching, imposter, away, watching, bot, team, gear: { title: gear.title }, titleColor }));
  const racing = Boolean(state.race) && !state.race.hunt;
  const practising = (phase === "lobby" && state.boss?.kind) || null;
  const beaten = phase === "lobby" ? {} : Object.fromEntries((state.race?.standings ?? []).map((s) => [s.id, s.inside && s.beaten < 6 ? "tunnels" : s.beaten + "/6"]));
  when("lobby", { phase, host, needed, people, racing, beaten, practising, crypts: Boolean(state.race), arena: Boolean(state.arena) }, () => {
    $("count").textContent = people.length + (people.length === 1 ? " player" : " players");
    const rowOf = (entry) => {
        const row = document.createElement("li");
        row.append(...nameTag(entry, true));
        if (entry.out) row.className = "out";
        if (beaten[entry.id]) {
          const far = document.createElement("small");
          far.className = "far";
          far.textContent = beaten[entry.id];
          row.append(far);
        }
        return row;
    };
    const waiting = phase === "lobby";
    const hosting = host === game.id;
    $("players").replaceChildren(...(state.arena ? teamRows(people, rowOf, waiting && hosting) : people.map(rowOf)));
    const empty = state.arena && [1, 2].find((team) => !people.some((p) => p.team === team && !p.away));
    $("start").hidden = !waiting || !hosting;
    $("bots").hidden = !waiting || !hosting || racing; // They can't play there.
    $("practice").hidden = !waiting || !hosting || Boolean(state.race || state.arena); // The Barrows has no group events.
    for (const button of $("practice-list").children) {
      if (button.dataset.boss) button.setAttribute("aria-pressed", String(button.dataset.boss === practising));
      else button.disabled = !practising;
    }
    $("add-bot").disabled = people.length >= 10; // MAX_PLAYERS in game.py
    $("remove-bot").disabled = !people.some((p) => p.bot);
    [...$("bot-list").children].forEach((button, i) => {
      const here = people.some((p) => p.outfit === OUTFITS.length + i);
      button.setAttribute("aria-pressed", String(here));
      button.disabled = !here && $("add-bot").disabled;
    });
    $("start").disabled = needed > 0 || Boolean(empty);
    $("waiting").hidden = !waiting;
    $("waiting").textContent = needed
      ? "Need " + needed + " more to start" + (hosting && !racing ? ", or add bots" : "")
      : hosting
        ? empty ? "Nobody is on Team " + empty : ""
        : "Waiting for the host to start";
  });
}

// The host can choose who to add. Choosing them again takes them out.
$("bot-list").append(
  ...BOTS.map(({ bot }, who) => {
    const button = document.createElement("button");
    button.type = "button";
    const canvas = newCanvas(40, 56);
    paint(canvas, OUTFITS.length + who);
    button.append(canvas, bot);
    button.addEventListener("click", () => send({ type: "bot", add: button.getAttribute("aria-pressed") !== "true", who }));
    return button;
  }),
);

// Everyone picks their own look, from the outfits nobody else has on.
$("outfits").append(
  ...OUTFITS.map(({ name }, outfit) => {
    const button = document.createElement("button");
    button.type = "button";
    button.title = name;
    button.setAttribute("aria-label", name);
    const canvas = newCanvas(40, 56);
    paint(canvas, outfit);
    button.append(canvas);
    button.addEventListener("click", () => wear(outfit));
    return button;
  }),
);

function showWardrobe({ phase, roster }) {
  $("wardrobe").hidden = phase !== "lobby";
  if (phase !== "lobby" && $("designer").open) $("designer").close();
  if (phase !== game.lastPhase && $("skills").open) $("skills").close(); // Something is starting.
  game.lastPhase = phase;
  when("wardrobe", roster.map((r) => [r.id, r.worn]), () => {
    $("design").setAttribute("aria-pressed", String(Array.isArray(roster.find((r) => r.id === game.id).worn)));
    [...$("outfits").children].forEach((button, outfit) => {
      const wearer = roster.find((r) => r.worn === outfit);
      button.setAttribute("aria-pressed", String(wearer?.id === game.id));
      button.disabled = Boolean(wearer) && wearer.id !== game.id;
    });
  });
}

function settingText(name, value) {
  if (name === "map") return ["Town", "Wilderness", "Barrows", "Prifddinas", "PvP Arena"][value];
  if (name === "firstBoss") return ["KBD", "Jad", "Zulrah", "Hunllef"][value]; // Then the others, in this order
  if (["health", "sharks", "heal"].includes(name)) return String(value);
  if (name === "roofs") return value ? "On" : "Off";
  if (name === "weather") return ["Off", "Fog", "Rain", "Night"][value];
  if (name === "energy" || name === "imposterEnergy") return value ? "Infinite" : "Normal";
  if (name === "imposters") return value ? String(value) : "Auto";
  if (["vision", "imposterVision", "killReach", "freezeReach"].includes(name)) return value + (value === 1 ? " tile" : " tiles");
  if ((name === "freezeTime" || name === "boss") && !value) return "Off";
  if (name === "bounty") return value ? value + "%" : "Off";
  if (name === "clueSteps") return value + (value === 1 ? " step" : " steps");
  return value ? value + "s" : "None";
}

// A box to type a number in. Anything outside its limits becomes the nearest
// one that is allowed. Empty means none of it, or for PKers, up to the game.
function numberBox(name, { label, min, max }) {
  const box = document.createElement("input");
  Object.assign(box, { type: "number", inputMode: "numeric", min, max, step: 1, title: label + ": " + min + " to " + max });
  if (name === "imposters") box.placeholder = "Auto";
  box.addEventListener("focus", () => box.select());
  box.addEventListener("change", () => {
    const typed = box.value.trim() === "" && !box.validity.badInput ? min : Number(box.value || NaN);
    const value = Number.isNaN(typed) ? game.state.settings[name] : Math.max(min, Math.min(max, Math.round(typed)));
    fillBox(box, name, value);
    send({ type: "setting", name, value });
  });
  box.addEventListener("keydown", (event) => {
    if (event.key === "Enter") box.blur(); // Which also sends it
  });
  return box;
}
function fillBox(box, name, value) {
  box.value = name === "imposters" && !value ? "" : value;
}

// The only ones that matter in a race, and what they are called there
const RACE_SETTINGS = { vision: "Vision", energy: "Run energy" };
const ARENA_SETTINGS = { health: "Player HP", sharks: "Sharks", heal: "Shark heals", energy: "Run energy" };

// And the ones that don't when there are PKers there
const NOT_IN_HUNT = ["roofs", "clueSteps", "boss", "firstBoss"];

// The map comes first, so it is at the top of the screen, not in the list.
const PICKS = [
  { label: "Town", settings: { map: 0 }, note: "Tasks around the town, with PKers about." },
  { label: "Wilderness", settings: { map: 1 }, note: "The same game, in the Wilderness." },
  { label: "Prifddinas", settings: { map: 3 }, note: "The same game, in the crystal city of the elves." },
  { label: "Barrows", settings: { map: 2, barrows: 1 }, note: "Follow your route of brothers, with PKers about." },
  { label: "Barrows Race", settings: { map: 2, barrows: 0 }, note: "Everyone for themselves: first to open the chest wins." },
  { label: "PvP Arena", settings: { map: 4 }, note: "Two teams fight, with four weapons each." },
];
$("map-list").append(
  ...PICKS.map(({ label, settings }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    // Which Barrows game it is goes first, so that nobody sees the other one.
    button.addEventListener("click", () => {
      for (const name of ["barrows", "map"]) if (name in settings && settings[name] !== game.state.settings[name]) send({ type: "setting", name, value: settings[name] });
    });
    return button;
  }),
);
function showMapPick({ phase, host, settings }) {
  $("map-pick").hidden = phase !== "lobby" || Boolean(game.state.boss); // Its bar goes there.
  const picked = PICKS.findIndex((pick) => Object.entries(pick.settings).every(([name, value]) => settings[name] === value));
  when("map-pick", { host, picked }, () => {
    const hosting = host === game.id;
    $("map-title").textContent = "Map: " + PICKS[picked].label;
    $("map-list").hidden = !hosting;
    [...$("map-list").children].forEach((button, i) => button.setAttribute("aria-pressed", String(i === picked)));
    $("map-note").textContent = PICKS[picked].note + (hosting ? "" : " The host picks the map.");
  });
}
// The host gets boxes and menus to change, and everyone else sees the values.
function showSettings({ phase, host, settings, race, arena }) {
  $("game-settings").hidden = phase !== "lobby";
  const hosting = host === game.id;
  const hunt = Boolean(race?.hunt);
  const few = arena ? ARENA_SETTINGS : race && !hunt ? RACE_SETTINGS : null;
  const shown = (name) => !["map", "barrows"].includes(name) && (few ? name in few : name in ARENA_SETTINGS && name !== "energy" ? false : !hunt || !NOT_IN_HUNT.includes(name));
  when("setting-list", { hosting, few, hunt }, () => {
    delete game.shown.settings; // Fresh rows need filling in
    $("setting-list").replaceChildren(
      ...Object.entries(game.settings).filter(([name]) => shown(name)).map(([name, setting]) => {
        const { choices } = setting;
        const label = few ? few[name] : setting.label;
        const row = document.createElement("label");
        const value = !hosting ? document.createElement("output") : choices ? document.createElement("select") : numberBox(name, setting);
        value.dataset.name = name;
        if (hosting && choices) {
          value.append(...choices.map((choice) => new Option(settingText(name, choice), choice)));
          value.addEventListener("change", () => send({ type: "setting", name, value: Number(value.value) }));
        }
        row.append(label, value);
        if (hosting && !choices) {
          const amount = document.createElement("span"); // So that the unit stays beside its number
          const unit = document.createElement("small");
          unit.textContent = name === "imposters" ? "" : settingText(name, 2).replace(/[\d ]/g, "");
          amount.append(value, unit);
          row.append(amount);
        }
        return row;
      }),
    );
  });
  when("settings", settings, () => {
    for (const value of $("setting-list").querySelectorAll("[data-name]")) {
      const { name } = value.dataset;
      if (value === document.activeElement && value.tagName === "INPUT") continue; // Being typed in
      if (value.tagName === "INPUT") fillBox(value, name, settings[name]);
      else value.value = hosting ? settings[name] : settingText(name, settings[name]);
    }
  });
}

// What to point arrows at: the next part of each task, every part if you are
// only pretending, and everything in the lobby, where it is all just for fun.
function activitiesLeft() {
  const { state, you } = game;
  if (state.phase === "lobby") return Object.keys(ACTIVITY_NAMES);
  return you.tasks.flatMap(({ done, parts }) => (you.imposter ? parts : parts.slice(done, done + 1)));
}

function showRaceList({ race, phase }) {
  const { you } = race;
  $("todo").hidden = !you;
  if (!you) return;
  when("tasks", { beaten: you.beaten, found: you.found, inside: you.inside, health: you.health }, () => {
    const text = "Brothers beaten: " + you.beaten.length + " of 6";
    $("todo-title").textContent = "Race to the chest";
    $("tasks-title").textContent = text;
    $("task-bar").setAttribute("aria-label", text);
    $("task-bar").firstElementChild.style.width = (100 * you.beaten.length) / 6 + "%";
    $("race-health").textContent = "Your hitpoints: " + you.health;
    $("task-list").replaceChildren(
      ...Object.entries(BROTHERS).map(([key, { name }]) => {
        const row = document.createElement("li");
        row.textContent = name;
        const notes = [];
        if (you.beaten.includes(key)) row.className = "done";
        else if (you.found === key) notes.push(you.inside ? "He guards the chest" : you.beaten.length === 5 ? "Your hidden tunnel is open" : "Hidden tunnel here. Beat the others first");
        for (const note of notes) {
          const small = document.createElement("small");
          small.textContent = note;
          row.append(small);
        }
        return row;
      }),
    );
  });
}

// Your route in the Barrows with PKers, and how far all the skillers are
function showRoute({ race, taskBar, you }) {
  const mine = race.you;
  $("todo").hidden = !taskBar;
  $("race-health").hidden = !mine;
  if (!taskBar) return;
  if (mine) game.route = mine; // It is not sent during meetings.
  const { route = [], beaten = [], found = null, health = 99 } = mine ?? game.route ?? {};
  when("tasks", { taskBar, route, beaten, found, health, imposter: you.imposter }, () => {
    const text = "Everyone's brothers: " + taskBar.done + " of " + taskBar.total;
    $("todo-title").textContent = you.imposter ? "Fake route" : "Your route: " + beaten.length + " of " + route.length;
    noteFakes(you.imposter);
    $("tasks-title").textContent = text;
    $("task-bar").setAttribute("aria-label", text);
    $("task-bar").firstElementChild.style.width = (taskBar.total ? (100 * taskBar.done) / taskBar.total : 0) + "%";
    $("race-health").textContent = "Your hitpoints: " + health;
    const line = (text, note, name = "") => {
      const row = document.createElement("li");
      row.textContent = text;
      row.className = name;
      if (note) {
        const small = document.createElement("small");
        small.textContent = note;
        row.append(small);
      }
      return row;
    };
    const steps = route.map((key, i) =>
      line(i + 1 + ". " + key, i === beaten.length && !found ? "Dig into his mound" : "", i < beaten.length ? "done" : i === beaten.length && !found ? "next" : ""),
    );
    if (found) steps.push(line(you.imposter ? "Stop them reaching the chest!" : "Get to the chest!", "Hidden tunnel in " + found + "'s crypt", "next"));
    else if (route.length && beaten.length === route.length) steps.push(line("Your route is finished", "Stay alive until everyone's is"));
    $("task-list").replaceChildren(...steps);
  });
}

function noteFakes(fake) {
  $("tasks-note").hidden = !fake;
  $("tasks-note").textContent = "Just for show, to blend in.";
}

function showTaskList(state) {
  const { you, taskBar, race } = state;
  if (!state.race?.hunt) noteFakes(false);
  if (race) $("clue").hidden = true;
  $("race-health").hidden = !race;
  if (race?.hunt) {
    showRoute(state);
    return;
  }
  if (race) {
    showRaceList(state);
    return;
  }
  $("todo").hidden = !taskBar;
  showClue(you);
  if (!taskBar) return;
  const near = nearestStep();
  when("tasks", { taskBar, tasks: you.tasks, imposter: you.imposter, near: near?.kind, spot: near?.place }, () => {
    const finished = you.tasks.filter(({ done, parts }) => done >= parts.length).length;
    $("todo-title").textContent = you.imposter ? "Fake tasks" : finished === you.tasks.length ? "Your tasks: all done!" : "Your tasks: " + finished + " of " + you.tasks.length;
    noteFakes(you.imposter);
    const text = "Everyone's tasks: " + taskBar.done + " of " + taskBar.total;
    $("tasks-title").textContent = text;
    $("task-bar").setAttribute("aria-label", text);
    $("task-bar").firstElementChild.style.width = (taskBar.total ? (100 * taskBar.done) / taskBar.total : 0) + "%";
    let pointed = false; // Only one is next
    $("task-list").replaceChildren(
      ...you.tasks.map(({ task, done, parts }) => {
        const row = document.createElement("li");
        row.textContent = TASK_NAMES[task];
        const over = !you.imposter && done >= parts.length;
        if (over) row.className = "done";
        else if (!you.imposter && !pointed && near?.kind === parts[done]) {
          row.className = "next";
          pointed = true;
        }
        const where = !over && nearestStep([you.imposter ? parts[0] : parts[done]])?.place;
        const step = you.imposter
          ? parts.length > 1 && parts.map((part) => ACTIVITY_NAMES[part]).join(", then ")
          : !over && parts.length > 1 && "Step " + (done + 1) + " of " + parts.length + ": " + ACTIVITY_NAMES[parts[done]];
        for (const [text, name] of [[step, "step"], [where, "where"]]) {
          if (!text) continue;
          const small = document.createElement("small");
          small.className = name;
          small.textContent = text;
          row.append(small);
        }
        return row;
      }),
    );
  });
}

// Your clue scroll: what it says, and for a map, that piece of the world in ink
function showClue({ clue }) {
  $("clue").hidden = !clue;
  when("clue", clue, () => {
    if (!clue) return;
    $("clue-title").textContent = "Clue scroll: " + clue.step + " of " + clue.of;
    $("clue-text").textContent = clue.text;
    $("clue-map").hidden = !clue.map;
    if (!clue.map) return;
    const { left, top, wide, tall, x, y } = clue.map;
    const canvas = $("clue-map");
    [canvas.width, canvas.height] = [wide * TILE, tall * TILE];
    const c = canvas.getContext("2d");
    c.filter = "sepia(0.85) contrast(0.9) brightness(1.15)";
    c.scale(1 / FINE, 1 / FINE);
    c.translate(-left * TILE * FINE, -top * TILE * FINE);
    c.drawImage(game.ground, 0, 0);
    for (const it of game.tall) c.drawImage(it.sprite, it.x * TILE * FINE, (it.y * TILE - 8) * FINE);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.filter = "none";
    const { line } = pen(c);
    const [a, b] = [(x - left + 0.5) * TILE, (y - top + 0.5) * TILE];
    for (const [color, thick] of [["#2c1d0c", 5], ["#d0241a", 3]]) for (const way of [-1, 1]) line(color, a - 7, b - 7 * way, a + 7, b + 7 * way, thick);
  });
}

// ---------- Task windows ----------

const TASK_HELP = {
  cooking: "Take each fish off while it is cooked, before it burns.",
  mining: "Click the rock with ore in it.",
  prayer: "Turn on the matching prayer before each attack lands.",
  fishing: "Pick the right tool for each fish. A wrong one scares it away.",
  agility: "Jump while the next stone is above water. If you fall in, you go back one.",
  woodcutting: "Chop until the tree falls, but stop while the ent is awake. It breaks your axe.",
  firemaking: "Feed it if it needs logs, light it if it is out, and fix it if it is broken.",
  smithing: "Heat the metal, then hammer it while it is hot. Too hot and it melts.",
  herbs: "Pick the herb you are asked for.",
  potion: "Add the ingredients in the order of the recipe.",
  attack: "Strike wherever the shield is not. It keeps moving.",
  strength: "Smash the boulder when the bar is full.",
  defence: "Watch where the blows come from, then block them in the same order.",
  hitpoints: "Heal exactly what is missing. Too much and the food is wasted.",
  ranged: "The wind blows your arrow along, so aim to one side of the target.",
  magic: "Put in as many of each rune as the spell needs, and no more.",
  runecraft: "Turn over two stones at a time to find the matching runes.",
  construction: "Pick the plank that fits the hole.",
  thieving: "Find which way each pin turns. A wrong one drops them all, so remember.",
  crafting: "Copy the pattern, one stitch at a time.",
  fletching: "Pick the arrows from the shortest to the longest.",
  slayer: "Every monster has something that beats it. Bring the right one.",
  hunter: "Watch which bush the chinchompa hides in, and follow it as they move.",
  sailing: "Steer between the rocks. Hitting them sets you back.",
};
const CURES = { feed: ["logs", "Feed"], light: ["flame", "Light"], fix: ["hammer", "Fix"] };
// "eye of newt" becomes "Eye of newt"
const capital = (text) => text[0].toUpperCase() + text.slice(1);

function taskButton(choice, picture, label) {
  const button = document.createElement("button");
  button.type = "button";
  const canvas = newCanvas(32, 32);
  if (picture) drawPicture(canvas, picture);
  const text = document.createElement("span");
  text.textContent = label;
  button.append(canvas, text);
  button.addEventListener("click", () => send({ type: "pick", choice }));
  return button;
}

// Pictures with a line of text under them.
function taskDisplay(pictures) {
  const display = document.createElement("div");
  display.className = "show";
  display.append(...Array.from({ length: pictures }, () => newCanvas(32, 32)), document.createElement("span"));
  return display;
}

const labelled = (choices) => Object.entries(choices).map(([choice, [picture, label]]) => taskButton(choice, picture, label));
// Buttons for places in a row or grid, sent by number
const numbered = (count, picture) => Array.from({ length: count }, (_, i) => taskButton(i, picture, ""));
const PLACES = { head: "High", body: "Middle", legs: "Low" };
const BLOWS = { left: ["fromLeft", "Left"], above: ["fromAbove", "Above"], right: ["fromRight", "Right"] };
const TURNS_OF_PICK = { left: ["left", "Left"], up: ["up2", "Up"], right: ["right", "Right"] };
const RUNES = ["air", "water", "earth", "fire", "nature", "law"];
const SLAYER_ITEMS = ["rock hammer", "bag of salt", "ice cooler", "earmuffs", "mirror shield", "facemask"];

function bars(count) {
  const heat = document.createElement("div");
  heat.className = "heat";
  heat.append(...Array.from({ length: count }, () => document.createElement("i")));
  return heat;
}

// The newer tasks: how to set out the board, and how to fill it in. fill gets
// the task, the parts of the board, and the task as it was the last time.
const NEW_TASKS = {
  attack: {
    unit: "hits",
    slip: "It hit the shield. ",
    board: () => Object.entries(PLACES).map(([place, label]) => taskButton(place, "guard", label)),
    fill(task, buttons) {
      Object.keys(PLACES).forEach((place, i) => {
        const open = place === task.open;
        drawPicture(buttons[i].firstChild, open ? "melee" : "guard");
        buttons[i].lastChild.textContent = PLACES[place] + (open ? ": open!" : ": guarded");
        buttons[i].className = open ? "go" : "";
      });
    },
  },
  strength: {
    unit: "smashes",
    slip: "Not hard enough. ",
    board(task) {
      const display = taskDisplay(1);
      display.append(bars(task.full));
      return [display, taskButton("smash", null, "Smash")];
    },
    fill(task, [display, smash]) {
      const full = task.power === task.full;
      drawPicture(display.firstChild, full ? "smashing" : "boulder");
      display.children[1].textContent = full ? "Full power. Smash it!" : "Building up power...";
      [...display.lastChild.children].forEach((bar, i) => (bar.className = i >= task.power ? "" : full ? "hot" : "warm"));
      smash.className = full ? "go" : "";
    },
  },
  defence: {
    unit: "rounds",
    slip: "Wrong side! Watch again. ",
    board: () => [taskDisplay(1), ...labelled(BLOWS)],
    fill(task, [display, ...buttons]) {
      drawPicture(display.firstChild, task.move ? BLOWS[task.move][0] : "knight");
      const blow = "Blow " + task.blow + " of " + task.length;
      display.lastChild.textContent = task.move
        ? blow + ": from " + { left: "the left", above: "above", right: "the right" }[task.move] + "!"
        : task.watching
          ? task.blow
            ? blow + "..."
            : "Get ready. Watch for " + task.length + " blows..."
          : "Now block them. " + task.blocked + " of " + task.length + " blocked";
      display.classList.toggle("danger", Boolean(task.move));
      for (const button of buttons) button.disabled = task.watching;
    },
  },
  hitpoints: {
    unit: "patients healed",
    slip: "That would be wasted. Start again. ",
    board(task) {
      const display = taskDisplay(1);
      const health = document.createElement("div");
      health.className = "health";
      health.append(document.createElement("i"));
      display.append(health);
      return [display, ...labelled(Object.fromEntries(Object.entries(task.foods).map(([food, heals]) => [food, [food, capital(food) + " +" + heals]])))];
    },
    fill(task, [display]) {
      drawPicture(display.firstChild, "patient");
      display.children[1].textContent = "Missing " + task.missing + " hitpoints";
      display.lastChild.firstChild.style.width = 100 - (100 * task.missing) / task.health + "%";
    },
  },
  ranged: {
    unit: "hits",
    slip: "Missed. ",
    board: (task) => [taskDisplay(1), ...numbered(task.width, "turf")],
    fill(task, [display, ...spots]) {
      const way = task.wind < 0 ? "left" : "right";
      const far = Math.abs(task.wind);
      drawPicture(display.firstChild, way);
      display.lastChild.textContent = "The wind blows " + far + (far === 1 ? " space" : " spaces") + " to the " + way;
      spots.forEach((button, i) => {
        const [target, landed] = [i === task.target, i === task.landed];
        drawPicture(button.firstChild, target ? (landed ? "hit" : "target") : landed ? "missed" : "turf");
        button.setAttribute("aria-label", "Space " + (i + 1) + (target ? ", target" : ""));
        button.disabled = task.landed !== null;
      });
    },
  },
  magic: {
    unit: "spells cast",
    slip: "Wrong rune! Start this spell again. ",
    board: () => [taskDisplay(1), ...RUNES.map((rune) => taskButton(rune, rune + " rune", ""))],
    fill(task, [display, ...runes]) {
      drawPicture(display.firstChild, "magic");
      display.lastChild.textContent = task.spell + ": " + Object.entries(task.cost).map(([rune, n]) => n + " " + rune).join(", ");
      runes.forEach((button, i) => (button.lastChild.textContent = capital(RUNES[i]) + (task.cast[RUNES[i]] ? " " + task.cast[RUNES[i]] + "/" + task.cost[RUNES[i]] : "")));
      runes.forEach((button, i) => (button.className = task.cast[RUNES[i]] ? "right" : ""));
    },
  },
  runecraft: {
    unit: "pairs",
    board: (task) => numbered(task.stones.length, "stone"),
    fill(task, stones) {
      stones.forEach((button, i) => {
        const rune = task.stones[i];
        drawPicture(button.firstChild, rune ? rune + " rune" : "stone");
        button.setAttribute("aria-label", "Stone " + (i + 1) + (rune ? ": " + rune : ""));
        button.className = task.found.includes(i) ? "right" : "";
      });
    },
  },
  construction: {
    unit: "planks",
    slip: "It doesn't fit. ",
    board: (task) => [taskDisplay(1), ...numbered(task.planks.length, null)],
    fill(task, [display, ...planks]) {
      drawPlank(display.firstChild, task.hole, true);
      display.lastChild.textContent = "Fill this hole";
      planks.forEach((button, i) => {
        drawPlank(button.firstChild, task.planks[i], false);
        button.setAttribute("aria-label", "Plank with heights " + task.planks[i].map((n) => n + 1).join(", "));
        button.disabled = task.busy;
      });
    },
  },
  thieving: {
    unit: "pins",
    slip: "The pins dropped! ",
    board: (task) => [taskDisplay(task.needed), ...labelled(TURNS_OF_PICK)],
    fill(task, [display]) {
      [...display.querySelectorAll("canvas")].forEach((canvas, i) => drawPicture(canvas, i < task.done ? "pinSet" : "pinDown"));
      display.lastChild.textContent = task.set.length ? "So far: " + task.set.join(", ") : "Which way does the first pin turn?";
    },
  },
  crafting: {
    unit: "patches",
    slip: "No stitch goes there. ",
    board: () => [taskDisplay(1), ...numbered(9, "cloth")],
    fill(task, [display, ...cells]) {
      drawPattern(display.firstChild, task.pattern);
      display.lastChild.textContent = "Copy this pattern";
      cells.forEach((button, i) => {
        const sewn = task.sewn.includes(i);
        drawPicture(button.firstChild, sewn ? "sewn" : "cloth");
        button.className = sewn ? "right" : "";
        button.setAttribute("aria-label", "Square " + (i + 1) + (sewn ? ", stitched" : task.pattern.includes(i) ? ", needs a stitch" : ""));
      });
    },
  },
  fletching: {
    unit: "bundles",
    slip: "There was a shorter one. ",
    board: (task) => numbered(task.lengths.length, null),
    fill(task, arrows) {
      arrows.forEach((button, i) => {
        const used = task.used.includes(i);
        drawArrow(button.firstChild, task.lengths[i]);
        button.setAttribute("aria-label", "Arrow of length " + task.lengths[i]);
        button.lastChild.textContent = used ? String(task.used.indexOf(i) + 1) : "";
        button.className = used ? "right" : "";
        button.disabled = used;
      });
    },
  },
  slayer: {
    unit: "slain",
    board: () => [taskDisplay(1), ...SLAYER_ITEMS.map((item) => taskButton(item, item, capital(item)))],
    fill(task, [display, ...items]) {
      drawPicture(display.firstChild, task.monster);
      display.lastChild.textContent = !task.using
        ? capital(task.monster)
        : task.using === task.right
          ? "The " + task.monster + " is slain!"
          : "It got you! Bring " + (task.right === "earmuffs" ? "" : "a ") + task.right + " for a " + task.monster + ".";
      display.classList.toggle("danger", Boolean(task.using) && task.using !== task.right);
      items.forEach((button, i) => {
        button.disabled = Boolean(task.using);
        button.setAttribute("aria-pressed", String(SLAYER_ITEMS[i] === task.using));
      });
    },
  },
  hunter: {
    unit: "caught",
    slip: "It got away. ",
    board: () => [...numbered(3, "bush"), document.createElement("p")],
    fill(task, parts, was) {
      const text = parts.pop();
      text.textContent = { look: "There it is! Keep watching...", swap: "The bushes are moving...", pick: "Which bush is it in?", show: task.last === "right" ? "Caught!" : "It was over here." }[task.stage];
      parts.forEach((button, i) => {
        drawPicture(button.firstChild, i !== task.at ? "bush" : task.stage === "show" && task.last === "right" ? "trapped" : "chinchompa");
        button.setAttribute("aria-label", "Bush " + (i + 1) + (i === task.at ? ", with a chinchompa" : ""));
        button.disabled = task.stage !== "pick";
        button.setAttribute("aria-pressed", String(i === task.picked));
      });
      // Each bush slides in from where it was.
      if (task.stage === "swap" && was?.swaps !== task.swaps) {
        const [a, b] = task.swap.map((i) => parts[i]);
        const gap = b.offsetLeft - a.offsetLeft;
        for (const [button, from, up] of [[a, gap, -26], [b, -gap, 26]]) {
          button.firstChild.animate(
            [{ transform: `translate(${from}px, 0)` }, { transform: `translate(${from / 2}px, ${up}px)` }, { transform: "none" }],
            { duration: game.tickMs * 0.8, easing: "ease-in-out" },
          );
        }
      }
    },
  },
  sailing: {
    unit: "rocks passed",
    slip: "You hit the rocks! ",
    board(task) {
      const sea = document.createElement("div");
      sea.className = "show";
      sea.append(newCanvas(task.lanes * 32, (task.sea.length + 1) * 32));
      return [sea, ...labelled({ left: ["left", "Left"], right: ["right", "Right"] })];
    },
    fill(task, [sea], was) {
      drawSea(sea.firstChild, task, was && task.bad > was.bad);
    },
  },
};

// The puzzle on the door you are at
function showDoor({ race }) {
  const puzzle = race?.you?.puzzle;
  $("door").hidden = !puzzle;
  when("door", puzzle, () => {
    if (!puzzle) return;
    const picture = (one, i) => {
      const canvas = newCanvas(32, 32);
      drawDoorPicture(canvas, one);
      if (i === undefined) {
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", doorPictureName(one));
        return canvas;
      }
      const button = document.createElement("button");
      button.type = "button";
      button.append(canvas);
      button.disabled = puzzle.stuck;
      button.setAttribute("aria-label", doorPictureName(one));
      button.title = String(i + 1);
      button.addEventListener("click", () => send({ type: "door", choice: i }));
      return button;
    };
    const next = document.createElement("span");
    next.textContent = "?";
    $("door-shown").replaceChildren(...puzzle.shown.map((one) => picture(one)), next);
    $("door-choices").replaceChildren(...puzzle.choices.map(picture));
    $("door-says").textContent = puzzle.stuck ? "Wrong! The pictures change." : "Pick one to open the door.";
  });
}
$("door-leave").addEventListener("click", () => send({ type: "door", choice: null }));
// Ahead of the other keys, as 1 to 3 are sabotages too
addEventListener("keydown", (event) => {
  const at = ["1", "2", "3", "Escape"].indexOf(event.key);
  if (!game || at < 0 || $("door").hidden || document.querySelector("dialog[open]") || ["INPUT", "SELECT"].includes(event.target.tagName)) return;
  event.stopImmediatePropagation();
  if (!event.repeat) send({ type: "door", choice: at === 3 ? null : at });
}, true);

function showVisitor({ you: { visitor } }) {
  $("visitor").hidden = !visitor;
  when("visitor", visitor && [visitor.kind, visitor.choices, visitor.rubs, visitor.won], () => {
    if (!visitor) return;
    const { name, says, won, lost, named } = VISITORS[visitor.kind];
    const face = $("visitor-face").getContext("2d");
    face.clearRect(0, 0, 40, 56);
    drawPerson(face, visitorSprite(visitor.kind), VIEW_LEFT, VIEW_TOP);
    $("visitor-title").textContent = name;
    $("visitor-says").textContent =
      visitor.won === null ? says(visitor) : visitor.won ? won + " " + LEAVES.won : lost + " " + LEAVES.lost;
    // The same buttons stay for as long as they can, so no click is lost.
    const board = $("visitor-board");
    if (board.dataset.kind !== visitor.kind || board.children.length !== visitor.choices.length) {
      board.dataset.kind = visitor.kind;
      board.replaceChildren(
        ...visitor.choices.map((_, i) => {
          const button = taskButton(i, null, "");
          button.addEventListener("click", (event) => {
            event.stopImmediatePropagation();
            send({ type: "visitor", choice: i });
          }, true);
          return button;
        }),
      );
    }
    [...board.children].forEach((button, i) => {
      drawPicture(button.firstChild, visitor.choices[i]);
      button.lastChild.textContent = named ? "Rub" : "";
      button.setAttribute("aria-label", named ? "Rub the lamp" : capital(visitor.choices[i]));
      button.disabled = visitor.won !== null;
    });
  });
  if (visitor) $("visitor-time").firstElementChild.style.width = visitor.won === null ? Math.min(100, (100 * visitor.seconds) / 18) + "%" : "0%";
}

function showTask({ you: { task } }) {
  const opening = task && $("task").hidden;
  $("task").hidden = !task;
  when("task-kind", task?.kind ?? null, () => {
    if (!task) return;
    delete game.shown.task; // A fresh board needs filling in
    game.lastTask = null;
    $("task-title").textContent = ACTIVITY_NAMES[task.kind];
    $("task-help").textContent = TASK_HELP[task.kind];
    $("task-board").className = task.kind;
    $("task-board").replaceChildren(
      ...(NEW_TASKS[task.kind] ? { [task.kind]: () => NEW_TASKS[task.kind].board(task) } : {
        cooking: () => task.fish.map((_, i) => taskButton(i, null, "")),
        mining: () => Array.from({ length: 9 }, (_, i) => taskButton(i, "rock", "")),
        fishing: () => [taskDisplay(1), taskButton("net", "net", "Net"), taskButton("pot", "pot", "Lobster pot"), taskButton("harpoon", "harpoon", "Harpoon")],
        agility: () => [taskDisplay(5), taskButton("jump", null, "Jump")],
        woodcutting: () => [taskDisplay(1), taskButton("chop", null, "Chop")],
        firemaking: () => [taskDisplay(1), ...Object.entries(CURES).map(([cure, [picture, label]]) => taskButton(cure, picture, label))],
        smithing: () => {
          const display = taskDisplay(1);
          const heat = document.createElement("div");
          heat.className = "heat";
          heat.append(...Array.from({ length: task.max }, () => document.createElement("i")));
          display.append(heat);
          return [display, taskButton("heat", "flame", "Heat"), taskButton("hammer", "hammer", "Hammer")];
        },
        herbs: () => [taskDisplay(1), ...task.plants.map((_, i) => taskButton(i, null, ""))],
        potion: () => {
          // The shelf changes with each potion, so these look up what they hold.
          const shelf = task.shelf.map((_, i) => {
            const button = taskButton(null, null, "");
            button.addEventListener("click", (event) => {
              event.stopImmediatePropagation();
              send({ type: "pick", choice: game.you.task?.shelf?.[i] });
            }, true);
            return button;
          });
          return [taskDisplay(1), ...shelf];
        },
        prayer: () => {
          return [taskDisplay(1), ...["melee", "ranged", "magic"].map((s) => taskButton(s, s, "Protect from " + s))];
        },
      })[task.kind](),
    );
  });
  if (!task) return;
  if (opening) $("task-board").querySelector("button").focus();
  when("task", task, () => {
    const parts = [...$("task-board").children];
    const { fill, unit, slip } = NEW_TASKS[task.kind] ?? {};
    if (fill) {
      fill(task, parts, game.lastTask);
      $("task-status").textContent = (task.last === "wrong" && slip ? slip : "") + task.done + " of " + task.needed + " " + unit;
      game.lastTask = task;
    } else if (task.kind === "cooking") {
      const labels = { raw: "Raw", cooked: "Cooked!", burnt: "Burnt", taken: "Done" };
      parts.forEach((button, i) => {
        const look = task.fish[i];
        drawPicture(button.firstChild, look);
        button.lastChild.textContent = labels[look];
        button.className = look;
        button.disabled = look === "taken";
      });
      $("task-status").textContent = task.fish.filter((f) => f === "taken").length + " of " + task.fish.length + " fish";
    } else if (task.kind === "mining") {
      parts.forEach((button, i) => {
        const ore = i === task.ore;
        drawPicture(button.firstChild, ore ? "ore" : "rock");
        button.setAttribute("aria-label", ore ? "Rock with ore" : "Empty rock");
      });
      $("task-status").textContent = task.mined + " of " + task.needed + " ore";
    } else if (task.kind === "fishing") {
      const [display, ...tools] = parts;
      const names = { net: "a net", pot: "a lobster pot", harpoon: "a harpoon" };
      drawPicture(display.firstChild, task.fish);
      display.lastChild.textContent = !task.using
        ? task.fish[0].toUpperCase() + task.fish.slice(1)
        : task.using === task.right
          ? "Catching the " + task.fish + "..."
          : "It got away! You catch " + task.fish + " with " + names[task.right] + ".";
      tools.forEach((button, i) => {
        button.disabled = Boolean(task.using);
        button.setAttribute("aria-pressed", String(["net", "pot", "harpoon"][i] === task.using));
      });
      $("task-status").textContent = task.caught + " of " + task.needed + " caught";
    } else if (task.kind === "agility") {
      const [display, jump] = parts;
      [...display.querySelectorAll("canvas")].forEach((canvas, i) => {
        drawPicture(canvas, i < task.jumped ? "up" : i === task.jumped ? task.stone : "sunk");
        // You, standing on the last stone you reached
        if (i === task.jumped - 1) {
          const me = spriteOf(game.state.roster.find((r) => r.id === game.id).outfit, "right");
          drawPerson(canvas.getContext("2d"), me, 8, 0, 0.5);
        }
      });
      display.lastChild.textContent = { sunk: "Under water. Wait...", up: "Jump now!", sinking: "It's sinking!" }[task.stone];
      jump.className = task.stone === "sunk" ? "" : "go";
      $("task-status").textContent =
        (task.last === "fell" ? "Splash! You fell in. " : "") + task.jumped + " of " + task.needed + " stones";
    } else if (task.kind === "woodcutting") {
      const [display, chop] = parts;
      drawPicture(display.firstChild, task.tree === "still" ? "tree" : task.tree);
      display.lastChild.textContent = { still: "The tree is still.", stirring: "The tree is stirring...", ent: "It's an ent! Wait!" }[task.tree];
      display.classList.toggle("danger", task.tree === "ent");
      chop.className = task.tree === "ent" ? "burnt" : "go";
      $("task-status").textContent =
        (task.last === "broke" ? "The ent broke your axe! " : "") + task.chopped + " of " + task.needed + " chops";
    } else if (task.kind === "firemaking") {
      const [display, ...cures] = parts;
      const fixed = task.busy && task.last === "right";
      drawPicture(display.firstChild, fixed ? "burning" : task.problem);
      display.lastChild.textContent = fixed
        ? "It's burning!"
        : { empty: "It has run out of logs.", out: "The fire has gone out.", broken: "The brazier is broken." }[task.problem];
      for (const button of cures) button.disabled = task.busy;
      $("task-status").textContent =
        (task.last === "wrong" && task.busy ? "That didn't help. " : "") + task.done + " of " + task.needed + " fixes";
    } else if (task.kind === "smithing") {
      const [display, heat, hammer] = parts;
      const hot = task.heat >= task.hot;
      drawPicture(display.firstChild, hot ? "hotSword" : "coldSword");
      display.children[1].textContent = !hot ? "Too cold to hammer" : task.heat + 2 > task.max ? "Very hot. More heat would melt it!" : "Hot enough to hammer";
      [...display.lastChild.children].forEach((bar, i) => (bar.className = i >= task.heat ? "" : hot ? "hot" : "warm"));
      hammer.className = hot ? "go" : "";
      heat.className = hot ? "" : "go";
      $("task-status").textContent =
        ({ melted: "It melted! You lost a hit. ", cold: "It was too cold. " }[task.last] || "") + task.hits + " of " + task.needed + " hits";
    } else if (task.kind === "herbs") {
      const [display, ...plants] = parts;
      drawPicture(display.firstChild, task.wanted);
      display.lastChild.textContent = "Find: " + capital(task.wanted);
      plants.forEach((button, i) => {
        drawPicture(button.firstChild, task.plants[i]);
        button.setAttribute("aria-label", capital(task.plants[i]));
      });
      $("task-status").textContent =
        (task.last === "wrong" ? "Wrong herb. " : "") + task.picked + " of " + task.needed + " picked";
    } else if (task.kind === "potion") {
      const [display, ...shelf] = parts;
      drawPicture(display.firstChild, "vial");
      display.lastChild.textContent =
        capital(task.potion) + ": " + task.recipe.map((item, i) => (i < task.added ? "✓ " : "") + item).join(", then ");
      shelf.forEach((button, i) => {
        drawPicture(button.firstChild, task.shelf[i]);
        button.lastChild.textContent = capital(task.shelf[i]);
        button.className = task.recipe.slice(0, task.added).includes(task.shelf[i]) ? "right" : "";
      });
      $("task-status").textContent =
        ({ spoiled: "Wrong one! Start this potion again. ", made: "Potion made! " }[task.last] || "") + task.made + " of " + task.needed + " potions";
    } else {
      const [attack, ...prayers] = parts;
      drawPicture(attack.firstChild, task.attack);
      attack.lastChild.textContent = "Incoming " + task.attack + " attack in " + task.left;
      prayers.forEach((button, i) =>
        button.setAttribute("aria-pressed", String(["melee", "ranged", "magic"][i] === task.praying)),
      );
      $("task-status").textContent =
        (task.last === "hit" ? "That one hit you. " : task.last === "blocked" ? "Blocked! " : "") +
        task.blocked + " of " + task.needed + " attacks blocked";
    }
  });
}

// Who a PKer has picked, or the nearest if they have not or that one got away
// Your bounty comes first, unless you have picked someone else.
const firstOf = (all) => all?.find(({ id }) => id === game.victim) ?? all?.find(({ id }) => id === game.you.bounty) ?? all?.[0];
const killTarget = ({ targets }) => firstOf(targets);
// The same for ice barrage, which reaches further
const freezeTarget = ({ barrage }) => firstOf(barrage?.targets);
// Everyone they could go for: those in reach, then those ice barrage can still hit
function anyTargets({ targets, barrage }) {
  const far = barrage && !barrage.used && game.state.phase === "play" ? barrage.targets : [];
  return [...targets, ...far.filter(({ id }) => !targets.some((t) => t.id === id))];
}
const pickedTarget = (you) => firstOf(anyTargets(you));
// With more than one, such as when they stand on the same tile, the PKer picks.
// They can do that while the kill cools down.
function showTargets(you) {
  const all = anyTargets(you);
  $("targets").hidden = all.length < 2;
  if (all.length < 2) {
    if (!all.length) game.victim = null;
    delete game.shown.targets;
    return;
  }
  const picked = pickedTarget(you).id;
  // By name, so that they stay put as people move
  const names = [...all].sort((a, b) => a.name.localeCompare(b.name));
  when("targets", [names, picked, you.bounty], () => {
    $("targets").replaceChildren(
      ...names.map(({ id, name }) => {
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("aria-pressed", String(id === picked));
        button.classList.toggle("bounty", id === you.bounty);
        const face = newCanvas(32, 24);
        drawPerson(face.getContext("2d"), spriteOf(game.state.roster.find((r) => r.id === id).outfit), 0, 0);
        const text = document.createElement("span");
        text.textContent = name;
        button.append(face, text);
        button.addEventListener("click", () => pickVictim(id));
        return button;
      }),
    );
    // On a phone they are in one row, which scrolls.
    const on = $("targets").querySelector('[aria-pressed="true"]');
    if (on) $("targets").scrollLeft = on.offsetLeft - ($("targets").clientWidth - on.offsetWidth) / 2 - $("targets").offsetLeft;
  });
}
function pickVictim(id) {
  game.victim = id;
  showActions(game.state);
}
function nextVictim() {
  const buttons = anyTargets(game.you).sort((a, b) => a.name.localeCompare(b.name));
  if (buttons.length < 2) return;
  const at = buttons.findIndex(({ id }) => id === pickedTarget(game.you).id);
  pickVictim(buttons[(at + 1) % buttons.length].id);
}
function killPicked() {
  const target = killTarget(game.you);
  if (target) send({ type: "kill", id: target.id });
}

function freezePicked() {
  const target = freezeTarget(game.you);
  if (target) send({ type: "freeze", id: target.id });
}

// In the lobby there is no button for it, only the key and the right-click menu.
function freezeForFun() {
  if (game.state.phase === "lobby") freezePicked();
}

function showBossBar({ phase, boss, you, race }) {
  const foe = race?.foes.find((f) => f.id === game.id);
  if (race) {
    $("boss").hidden = !foe;
    if (!foe) return;
    const { name, says, prayer } = BROTHERS[foe.key];
    $("boss-name").textContent = name;
    $("boss-health").style.width = foe.health + "%";
    $("boss-bar").setAttribute("aria-label", "Health: " + foe.health + "%");
    $("boss-note").textContent = you.prayer === prayer ? "Blocked! Your hitpoints: " + race.you.health : "He uses " + says + ". Your hitpoints: " + race.you.health;
    return;
  }
  const practice = phase === "lobby";
  // On a small screen the panels would cover a practice fight. They go back as they were after it.
  if (innerWidth <= 760 && ((practice || you.fighting) && Boolean(boss)) !== Boolean(game.tidied)) {
    game.tidied = (practice || you.fighting) && Boolean(boss);
    for (const id of ["lobby", "todo", "clue", "corner", "settings", "chat"]) setFold($(id), game.tidied || foldedNow(id));
  }
  $("boss").hidden = !boss || !(practice || phase === "play");
  if (!boss) return;
  const jad = boss.kind === "jad";
  const hurt = " Hits taken: " + you.jadHits + " of " + boss.deadly + ".";
  const prize = practice ? "It's just for practice" : "Kill it together and the task bar leaps ahead";
  $("boss-name").textContent = BOSS_NAMES[boss.kind];
  $("boss-health").style.width = boss.health + "%";
  $("boss-bar").setAttribute("aria-label", "Health: " + boss.health + "%");
  $("boss-note").textContent =
    boss.ending === "slain" ? (practice ? "Slain! Well practised." : "Slain! The task bar leaps ahead.")
    : boss.ending ? "He got away."
    : jad && you.fighting ? "Fire in his mouth: pray Magic. Up on his hind legs: pray Missiles. Hits taken: " + you.jadHits + " of " + boss.deadly + "."
    : boss.kind === "zulrah" && boss.seconds > 69 ? "It has risen near the " + boss.place + "! " + prize + ", but 3 hits " + (practice ? "send you back to the bank." : "kill you.")
    : boss.kind === "zulrah" && boss.under ? "It has gone under! It comes back up nearby. Leaves in " + boss.seconds + "s." + hurt
    : boss.storms.some(({ yours }) => yours) ? "A tornado is after you! Keep moving until it fades." + hurt
    : boss.kind === "hunllef" && boss.seconds > 72 ? "It has appeared near the " + boss.place + "! " + prize + ", but 3 hits " + (practice ? "send you back to the bank." : "kill you.")
    : boss.kind === "hunllef" ? { ranged: "Green glow: pray Missiles.", magic: "Purple glow: pray Magic." }[boss.form] + " Get off the tiles where crystals are coming up." + hurt
    : boss.kind === "zulrah" ? { green: "Green: pray Missiles.", blue: "Blue: pray Magic.", red: "Red: prayers don't help. Get off the tiles its tail is about to hit!" }[boss.form] + (boss.form === "red" ? "" : " Stay out of the venom.") + hurt
    : jad && boss.seconds > 52 ? "He has landed near the " + boss.place + "! " + prize.replace("it ", "him ") + ", but 2 hits without the right prayer " + (practice ? "send you back to the bank." : "kill you.")
    : boss.seconds > 52 ? "He has landed near the " + boss.place + "! " + prize.replace("it ", "him ") + "."
    : "Near the " + boss.place + ". Leaves in " + boss.seconds + "s" + (you.fighting ? ". You're fighting!" : "");
}

const PRAYERS = ["magic", "ranged", "melee"];
function showActions({ phase, you, sabotage, teleblock }) {
  const playing = phase === "play";
  const role = !playing ? "" : you.watching ? "Watching until the next game" : !you.alive ? game.state.arena ? "You are out" : "You are a ghost" : game.state.arena ? "You are on Team " + teamOf(game.id) : game.state.race && !game.state.race.hunt ? "Race to the chest" : you.imposter ? "You are a PKer" : "You are a skiller";
  $("role").textContent = role;
  $("goal").classList.toggle("imposter", Boolean(you.imposter));
  $("kill").hidden = !(playing && you.alive && you.imposter);
  showTargets(you);
  const target = killTarget(you);
  $("kill").disabled = you.killWait > 0 || !target;
  setDeed("kill", "skull", you.killWait > 0 ? "Kill in " + you.killWait + "s" : target ? "Kill " + target.name : "Nobody to kill", you.killWait / game.state.settings.killWait);
  const { barrage } = you;
  $("freeze").hidden = !barrage || !playing; // It would cover the settings in the lobby.
  if (barrage) {
    const cold = freezeTarget(you);
    $("freeze").disabled = barrage.used || barrage.seconds > 0 || !cold;
    const text = barrage.used
      ? "Ice used this round"
      : barrage.seconds > 0
        ? "Ice in " + barrage.seconds + "s"
        : cold
          ? "Freeze " + cold.name
          : "Nobody to freeze";
    setDeed("freeze", "iceBlock", text, barrage.used ? 0 : barrage.seconds / game.state.settings.freezeWait);
  }
  $("attack").hidden = !you.canFight;
  const { race } = game.state;
  $("attack").textContent = "Attack " + (race ? "him" : game.state.boss?.kind === "jad" ? "Jad" : game.state.boss?.kind === "zulrah" ? "Zulrah" : game.state.boss?.kind === "hunllef" ? "the Hunllef" : "the dragon") + " (A)";
  $("race-act").hidden = !race?.near.length;
  if (race?.near.length) $("race-act").textContent = race.near[0].label + " (E)";
  $("pray-melee").hidden = !race;
  $("prayers").classList.toggle("three", Boolean(race));
  $("prayers").hidden = !you.canPray;
  $("prayers").classList.toggle("close", Boolean(you.canFight || you.fighting)); // Then draw() puts them by you.
  for (const kind of PRAYERS) {
    if (you.canPray) drawPicture($("pray-" + kind).firstElementChild, kind);
    $("pray-" + kind).setAttribute("aria-pressed", String(you.prayer === kind));
  }
  $("use").hidden = !you.station || Boolean(you.task);
  if (you.station) $("use").textContent = ACTIVITY_NAMES[you.station] + " (E)";
  $("sabotages").hidden = !you.canSabotage && !(sabotage && playing && you.imposter && you.alive);
  $("dragon").hidden = Boolean(race?.hunt);
  const sabotages = race?.hunt
    ? [["lights", "Snuff candles", "out"], ["teleblock", "Cave-in", "rock"], ["events", "Restless brother", "melee"]]
    : [["lights", "Lights out", "out"], ["dragon", "Elvarg", "dragonHead"], ["teleblock", "Teleblock", "teleblocked"], ["events", "Random events", "lamp"]];
  $("sabotage-title").textContent = sabotage ? "A sabotage is under way" : you.sabotageWait > 0 ? "Sabotage in " + you.sabotageWait + "s" : "Sabotage: ready!";
  $("sabotage-title").classList.toggle("ready", !sabotage && !you.sabotageWait);
  sabotages.forEach(([id, label, art], i) => {
    $(id).disabled = you.sabotageWait > 0 || Boolean(sabotage);
    setDeed(id, art, label, 0, i + 1);
  });
  $("deeds").hidden = $("kill").hidden && $("freeze").hidden && $("sabotages").hidden;
  $("strikes").hidden = $("kill").hidden && $("freeze").hidden;
  showGoal(game.state);
  $("repair").hidden = !you.repair;
  $("repair").textContent = sabotage?.kind === "dragon" ? "Fire the ballista (F)" : "Relight the brazier (F)";
  $("dig").hidden = !you.canDig;
  $("table").hidden = !you.canTable;
  $("orb").hidden = !you.canOrb;
  $("bank").hidden = !you.canBank || Boolean(you.sparring);
  $("dummy-spec").hidden = !you.sparring || !canSpec();
  $("pool").hidden = !you.atPool;
  $("pool").disabled = !you.poolReady || you.energy >= 100;
  $("pool").textContent = !you.poolReady
    ? you.imposter
      ? "Pool fills in " + you.poolWait + "s"
      : "Finish a task to fill the pool"
    : you.energy >= 100
      ? "Energy is full"
      : "Use the energy pool (C)";
  const cave = race?.caveIn;
  const trapped = cave && you.alive && [cave.key + "'s crypt", cave.key + "'s mound"].includes($("place").textContent);
  $("alarm").hidden = !sabotage && !(you.blocked && teleblock) && !you.frozen && !trapped;
  if (trapped) {
    $("alarm-text").textContent = "Cave-in! Nobody can get in or out of " + cave.key + "'s crypt.";
    $("alarm-time").textContent = cave.seconds + "s";
  }
  if (you.blocked && teleblock) {
    $("alarm-text").textContent = "Teleblocked! You can't get through until it wears off.";
    $("alarm-time").textContent = teleblock.seconds + "s";
  }
  document.body.classList.toggle("dragon", sabotage?.kind === "dragon");
  if (sabotage) {
    const left = sabotage.left.length;
    const text =
      race?.hunt
        ? "The candles are out! Relight the braziers at the camp. " + left + " to go"
        : sabotage.kind === "lights"
        ? "Lights out! Relight the lighthouse braziers. " + left + " to go"
        : "Elvarg is attacking the bank! " +
          (sabotage.helped
            ? "Someone else must fire the other tower's ballista."
            : left === 1
              ? "One more ballista to fire!"
              : "Two players must each fire a tower ballista.");
    $("alarm-text").textContent = text;
    $("alarm-time").textContent = sabotage.seconds === null ? "" : sabotage.seconds + "s";
  }
  if (you.frozen) {
    $("alarm-text").textContent = "Frozen! You can't move until the ice melts.";
    $("alarm-time").textContent = you.frozen + "s";
  }
  $("report").hidden = !you.body;
  $("trapdoor").hidden = !you.trapdoor;
  $("trapdoor").disabled = you.trapdoorWait > 0;
  $("trapdoor").textContent = you.trapdoorWait > 0 ? (race ? "Passage in " : "Trapdoor in ") + you.trapdoorWait + "s" : (race ? "Passage to " : "Trapdoor to ") + you.trapdoor + " (V)";
  $("bell").hidden = !you.bell;
  $("bell").disabled = you.bellWait > 0 || Boolean(sabotage);
  $("bell").textContent = sabotage ? "No bell during a sabotage" : you.bellWait > 0 ? "Bell in " + you.bellWait + "s" : "Ring bell (B)";
}

function showMeeting(state) {
  const { phase, you, result } = state;
  const roster = state.roster.filter((r) => !r.watching);
  const open = phase === "meeting" || phase === "result";
  if ($("meeting").hidden === open) {
    $("meeting").hidden = !open;
    // One chat box, which moves into the meeting while it is on.
    (open ? $("meeting-chat") : $("game")).append($("chat"));
    game.shown.chat = null; // Moving it loses its place
    game.choice = undefined; // Who you have selected: an id, or null to skip
  }
  if (!open) $("world-status").textContent = "";
  if (!open) return;
  $("meeting-title").textContent = state.meeting;
  $("meeting-status").textContent = result
    ? result.text
    : !you.alive
      ? "You are dead, so you can only watch. " + (state.voting ? state.seconds + "s left" : "Voting opens in " + state.seconds + "s")
      : !state.voting
        ? "Talk it over. Voting opens in " + state.seconds + "s"
        : you.voted
          ? "Waiting for the others. " + state.seconds + "s left"
          : "Select, then confirm your vote. " + state.seconds + "s left";
  const canVote = state.voting && you.alive && !you.voted;
  when("ballot", { roster, canVote, result }, () => {
    const names = new Map(roster.map((r) => [r.id, r.name]));
    const votersFor = (id) =>
      result ? result.votes.filter((v) => v.target === id).map((v) => names.get(v.voter)).filter(Boolean) : [];
    $("ballot").replaceChildren(
      ...roster.map((entry) => {
        const button = document.createElement("button");
        button.type = "button";
        button.disabled = !canVote || entry.out;
        if (entry.out) button.className = "out";
        button.append(...nameTag(entry));
        const note = document.createElement("small");
        const voters = votersFor(entry.id);
        note.textContent = voters.length
          ? "Voted for by " + voters.join(", ")
          : entry.out
            ? "Dead"
            : !result && entry.voted
              ? "Has voted"
              : "";
        button.append(note);
        button.dataset.id = entry.id;
        button.addEventListener("click", () => choose(entry.id));
        return button;
      }),
    );
    const skipped = votersFor(null);
    $("skip").disabled = !canVote;
    $("skip").textContent = skipped.length ? "Skipped: " + skipped.join(", ") : "Skip vote";
  });
  $("meeting-world").hidden = phase !== "meeting";
  $("world-status").textContent = $("meeting-status").textContent;
  showChoice(canVote);
}

// Voting takes two steps: select someone (or skip), then confirm.
function choose(id) {
  game.choice = id;
  showChoice(true);
}

function showChoice(canVote) {
  const chosen = game.state.roster.find((r) => r.id === game.choice && !r.out);
  if (game.choice !== null && !chosen) game.choice = undefined; // They left
  const picked = canVote && game.choice !== undefined;
  for (const button of $("ballot").children) {
    button.setAttribute("aria-pressed", String(picked && Number(button.dataset.id) === game.choice));
  }
  $("skip").setAttribute("aria-pressed", String(picked && game.choice === null));
  $("confirm").hidden = !canVote;
  $("confirm").disabled = !picked;
  $("confirm").textContent = !picked ? "Select someone or skip" : chosen ? "Confirm vote for " + chosen.name : "Confirm skip";
}

function showBanner(state, before) {
  const { phase, you, winner, winReason, roster, host, summary } = state;
  if (holding()) {
    $("banner").hidden = true;
    return;
  }
  $("summary").hidden = phase !== "over";
  $("banner").classList.toggle("wide", phase === "over");
  $("banner").querySelector(".fold").hidden = phase !== "over";
  const banner = (title, text, seconds) => {
    $("banner-title").textContent = title;
    $("banner-text").textContent = text;
    $("banner").hidden = false;
    setFold($("banner"), false);
    game.bannerEnds = seconds ? performance.now() + seconds * 1000 : Infinity;
  };
  if (phase === "over") {
    when("over", { winner, host, roster }, () => {
      const first = roster.find((r) => r.id === winner);
      const imposters = roster.filter((r) => r.imposter).map((r) => r.name);
      banner(
        /^(team|draw)/.test(winner) ? (winner === "draw" ? "It's a draw!" : "Team " + winner.at(-1) + " wins!") : typeof winner === "number" ? (winner === game.id ? "You win the race!" : (first?.name ?? "Someone") + " wins the race!") : winner === "imposters" ? "The PKers win!" : "The skillers win!",
        winReason + (imposters.length ? " PKers: " + imposters.join(", ") + "." : ""),
      );
      showSummary(summary, roster);
      $("again").hidden = host !== game.id;
      if (host !== game.id) $("banner-text").textContent += " Waiting for the host.";
    });
  } else {
    $("again").hidden = true;
    delete game.shown.over;
    if (you.watching && phase !== "lobby") {
      when("late", true, () => banner("You're watching this one", "You came in partway, so you're a ghost for now. You'll play in the next game.", 8));
    }
    if (phase === "play" && before.phase === "lobby") {
      const allies = roster.filter((r) => r.imposter && r.id !== game.id).map((r) => r.name);
      if (state.arena) {
        const mine = roster.filter((r) => r.team === teamOf(game.id) && r.id !== game.id).map((r) => r.name);
        banner("You are on Team " + teamOf(game.id), "Click someone on the other team to attack them. The last team standing wins." + (mine.length ? " With you: " + mine.join(", ") + "." : ""), 6);
      } else if (state.race?.hunt) {
        banner(
          you.imposter ? "You are a PKer" : "You are a skiller",
          you.imposter
            ? "Kill skillers without being caught, and pretend to follow your route. The loose slabs in the crypts are passages only PKers can use." + (allies.length ? " With you: " + allies.join(" and ") + "." : "")
            : "Beat the brothers on your route, in order. Once every route is finished the hidden tunnel opens, and opening the chest wins. Find the PKer before then!",
          8,
        );
      } else if (state.race) {
        banner("Race to the chest!", "Right-click a mound to dig. Beat all six brothers, with the right prayer against each. One crypt hides your way into the tunnels, and the first to open the chest wins.", 9);
      } else if (you.imposter) {
        banner(
          "You are a PKer",
          "Kill skillers without being caught, and pretend to do tasks. Only PKers can use trapdoors." + (allies.length ? (allies.length > 1 ? " Your partners are " : " Your partner is ") + allies.join(" and ") + "." : ""),
          6,
        );
      } else banner("You are a skiller", "Finish your tasks at the yellow arrows, or find the PKer and vote them out.", 6);
    } else if (phase === "play" && before.you.alive && !you.alive) {
      banner("Oh dear, you are dead!", state.arena ? "Your team fights on without you." : "You are a ghost now, and can walk through walls." + (you.imposter ? "" : " Your " + (state.race ? "route still counts" : "tasks still count") + ", so keep going."), 6);
    } else if (phase !== before.phase || performance.now() > game.bannerEnds) $("banner").hidden = true;
  }
}

// What everyone did, with the best of each column in gold and the
// most ticks wasted in red
function showSummary({ seconds, players, boss, hunt }, roster) {
  $("summary-time").textContent = "Time played: " + Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  const role = new Map(roster.map((r) => [r.id, r]));
  // Title, what to show, and the number to compare
  const race = players.some((p) => p.beaten !== undefined);
  const arena = players.some((p) => p.dealt !== undefined);
  const columns = arena ? [
    ["Team", (p) => role.get(p.id).team, () => 0],
    ["Damage", (p) => p.dealt ?? 0, (p) => p.dealt ?? 0],
    ["Kills", (p) => p.felled ?? 0, (p) => p.felled ?? 0],
    ["Sharks eaten", (p) => p.sharks ?? 0, () => 0],
    ["Tiles walked", (p) => p.tiles, (p) => p.tiles],
  ] : race ? [
    ["Brothers beaten", (p) => (p.beaten ?? 0) + "/6", (p) => p.beaten ?? 0],
    ["Deaths", (p) => p.deaths ?? 0, (p) => p.deaths ?? 0],
    ["Tiles walked", (p) => p.tiles, (p) => p.tiles],
    ["Wasted ticks", (p) => p.wasted, (p) => p.wasted],
  ] : [
    [hunt ? "Route" : "Tasks", (p) => (role.get(p.id).imposter ? "-" : p.done + "/" + p.parts), (p) => p.done],
    ["Tiles walked", (p) => p.tiles, (p) => p.tiles],
    ["Wasted ticks", (p) => p.wasted, (p) => p.wasted],
    ["Kills", (p) => (role.get(p.id).imposter ? p.kills : "-"), (p) => p.kills],
    ["Bodies reported", (p) => p.reports, (p) => p.reports],
    ["Sabotages fixed", (p) => p.repairs, (p) => p.repairs],
    ...(hunt ? [["Knocked out", (p) => p.knocked, (p) => p.knocked]] : [["Random events", (p) => p.events, (p) => p.events], ["Clue scrolls", (p) => p.clues, (p) => p.clues]]),
    ["Right votes", (p) => (p.votes ? p.rightVotes + "/" + p.votes : "-"), (p) => p.rightVotes],
    ...(boss ? [["Damage to " + ({ jad: "Jad", zulrah: "Zulrah", hunllef: "the Hunllef" }[boss] ?? "KBD"), (p) => p.boss, (p) => p.boss]] : []),
  ];
  const cell = (kind, text, name) => {
    const box = document.createElement(kind);
    box.append(text);
    if (name) box.className = name;
    return box;
  };
  const head = document.createElement("tr");
  head.append(cell("th", "Player"), ...columns.map(([title]) => cell("th", title)));
  const most = columns.map(([, , value]) => Math.max(...players.map(value)));
  const rows = players.map((p) => {
    const row = document.createElement("tr");
    const who = cell("th", "");
    who.append(...nameTag(role.get(p.id), true));
    row.append(
      who,
      ...columns.map(([title, show, value], i) => {
        const text = String(show(p));
        const top = most[i] > 0 && value(p) === most[i] && text !== "-";
        return cell("td", text, top && (["Wasted ticks", "Deaths", "Knocked out"].includes(title) ? "slacker" : "best"));
      }),
    );
    return row;
  });
  $("summary-table").replaceChildren(head, ...rows);
}

// When someone's death ends the game, everyone gets to see all of it first,
// wherever they were. holding: whether that is still going on.
const LAST_PAUSE = 400;
const holding = () => performance.now() < (game?.curtain ?? 0);
function holdScene({ phase, final, bodies, specs }, before, now) {
  if (phase !== "over") {
    Object.assign(game, { curtain: 0, lastKill: null, due: false });
    endKillCam();
  }
  if (phase !== "over" || before.phase === "over") return;
  game.due = true; // The scene has yet to be shown.
  const mine = game.state.players.find((p) => p.id === game.id);
  const far = (b) => Math.hypot(b.x - mine.x, b.y - mine.y);
  const fallen = before.phase === "play" ? bodies.filter((b) => final.includes(b.id)).sort((a, b) => far(a) - far(b)) : [];
  if (!fallen.length) return;
  game.lastKill = fallen[0];
  if (!inPart(game.area, fallen[0].x, fallen[0].y)) Object.assign(game, { area: partOf(game.map, fallen[0].x, fallen[0].y), world: null });
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let length = Math.max(...fallen.map(({ id }) => game.deaths.get(id))) - now + (still ? 800 : DEATH_LENGTH * 1000) + LAST_PAUSE;
  if (game.state.arena) length += startKillCam(fallen[0], specs.filter((spec) => !before.specs.some((s) => s.id === spec.id)), now, still);
  game.curtain = now + length + 2000; // The timer below ends it, so that nothing else is shown in between.
  const { state } = game;
  const ours = game;
  setTimeout(() => {
    if (game !== ours || game.state.phase !== "over") return;
    game.curtain = 0;
    endKillCam();
    showBanner(game.state, state);
    showScene(game.state);
  }, length);
}

const VICTORY_LENGTH = 8000;
const UNSKIPPABLE = 5000; // How much of it everyone has to watch
const canSkip = () => Boolean(game?.victory) && performance.now() - game.victory.start >= UNSKIPPABLE;
function showScene({ scene, phase, winner, winReason, roster }) {
  const now = performance.now();
  if (holding()) return;
  if (phase === "over" && game.due && winner !== "draw") {
    game.due = false;
    const team = String(winner).startsWith("team") && Number(winner.at(-1));
    const outfits = (imposter) => roster.filter((r) => !r.watching && (team ? !imposter && r.team === team : Boolean(r.imposter) === imposter)).map((r) => r.outfit);
    const pk = winner === "imposters";
    const first = roster.find((r) => r.id === winner);
    game.victory = {
      start: now,
      racer: first?.outfit,
      others: roster.filter((r) => !r.watching && r !== first).map((r) => r.outfit),
      pk,
      burning: pk && winReason.includes("Elvarg"),
      skillers: outfits(false),
      pkers: outfits(true),
      text: (team ? "Team " + team + " wins! " : typeof winner === "number" ? "" : pk ? "The PKers win! " : "The skillers win! ") + winReason,
    };
  } else if (phase !== "over" || winner === "draw" || now - game.victory?.start > VICTORY_LENGTH) game.victory = null;
  const open = Boolean(scene || game.victory);
  $("scene-hint").hidden = !canSkip();
  if (open !== $("scene").hidden) return;
  $("scene").hidden = !open;
  if (open) cutTo(null);
  if (open) sound.scene(scene ? "fire" : game.victory.racer !== undefined ? "raceWon" : game.victory.pk ? "pkVictory" : "victory");
  $("scene-text").textContent = "";
  game.sceneStart = performance.now();
}

function skipVictory() {
  if (!canSkip()) return;
  game.victory = null;
  $("scene").hidden = true;
  sound.hush();
}

// Called every frame while someone is being thrown out, or the winners
// celebrate.
function playScene(now) {
  const { scene } = game.state;
  $("scene-hint").hidden = !canSkip();
  const canvas = $("scene-view");
  const ratio = devicePixelRatio || 1;
  canvas.width = Math.round(innerWidth * ratio);
  canvas.height = Math.round(innerHeight * ratio);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!scene) {
    const { start, pk, burning, skillers, pkers, text, racer, others } = game.victory;
    const t = still ? 3 : Math.max(0, now - start) / 1000;
    if (racer !== undefined) drawRaceVictory(canvas, racer, others, t);
    else if (pk) drawPkVictory(canvas, skillers, pkers, t, burning);
    else drawVictory(canvas, skillers, pkers, t);
    if ($("scene-text").textContent !== text) $("scene-text").textContent = text;
    return;
  }
  const t = still ? FIRE_UNTIL + 2 : (now - game.sceneStart) / 1000;
  drawScene(canvas, spriteOf(dress(scene.outfit, scene.gear), "left"), t);
  // The verdict comes only once the fire is out.
  const text = t < FIRE_UNTIL + 0.6 ? scene.name + " was thrown to Elvarg..." : scene.verdict;
  if ($("scene-text").textContent !== text) $("scene-text").textContent = text;
}

function showChat({ phase, you }) {
  $("chat").hidden = !you.canChat;
  // A hidden box cannot scroll, so catch up to the newest message on opening.
  when("chat", you.canChat, () => ($("chat-log").scrollTop = $("chat-log").scrollHeight));
  $("chat-text").placeholder = !you.alive && phase !== "over" && !game.state.arena ? "Only ghosts can hear you" : "Say something";
}

function addChat({ name, text, ghost }) {
  const log = $("chat-log");
  const atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 30;
  const line = document.createElement("p");
  if (name) {
    const who = document.createElement("b");
    who.textContent = name + (ghost ? " (ghost)" : "") + ": ";
    line.append(who, text);
  } else {
    line.className = "news";
    line.textContent = text;
  }
  log.append(line);
  if ($("chat").classList.contains("folded") && !$("meeting").contains($("chat"))) {
    unread++;
    $("unread").textContent = "(" + unread + " new)";
  }
  while (log.children.length > 100) log.firstElementChild.remove();
  if (atEnd) log.scrollTop = log.scrollHeight;
}

// ---------- Minimizing panels ----------

let unread = 0;
function setFold(panel, folded) {
  panel.classList.toggle("folded", folded);
  const button = panel.querySelector(".fold");
  button.textContent = folded ? "+" : "\u2013";
  button.title = folded ? "Show" : "Minimize";
  button.setAttribute("aria-expanded", String(!folded));
  if (panel.id === "chat" && !folded) {
    unread = 0;
    $("unread").textContent = "";
    $("chat-log").scrollTop = $("chat-log").scrollHeight;
  }
}
// These stay how you left them. On a phone, the settings start out of
// the way, and so does the chat on a small one.
const folds = saved("folds") ?? (innerWidth <= 560 ? { settings: true, chat: innerHeight <= 700, deeds: innerHeight <= 700 } : {});
// In a game the lobby panel starts folded, out of the way of your tasks.
const foldName = (id) => (id === "lobby" && game && game.state.phase !== "lobby" ? "lobbyInGame" : id);
const foldedNow = (id) => Boolean(folds[foldName(id)] ?? foldName(id) === "lobbyInGame");
for (const id of ["lobby", "todo", "clue", "map-pick", "corner", "settings", "chat", "banner", "deeds"]) {
  const panel = $(id);
  setFold(panel, Boolean(folds[id]));
  panel.querySelector(".fold").addEventListener("click", () => {
    const folded = !panel.classList.contains("folded");
    setFold(panel, folded);
    if (id === "banner") return;
    // A phone only has room for one of these at a time.
    const other = { settings: "corner", corner: "settings" }[id];
    if (other && !folded && innerWidth <= 560) setFold($(other), (folds[other] = true));
    folds[foldName(id)] = folded;
    save("folds", folds);
  });
}

// ---------- Panel sizes ----------

const SIZES = [75, 100, 125, 150, 175, 200]; // Percent
const sizes = { map: 100, chat: 100, ...saved("sizes") };
function showSizes() {
  for (const row of document.querySelectorAll(".size")) {
    const name = row.dataset.size;
    if (!SIZES.includes(sizes[name])) sizes[name] = 100;
    const at = SIZES.indexOf(sizes[name]);
    const [smaller, bigger] = row.querySelectorAll("button");
    [smaller.disabled, bigger.disabled] = [at === 0, at === SIZES.length - 1];
    row.querySelector("output").textContent = sizes[name] + "%";
    $("game").style.setProperty("--" + name + "-wish", sizes[name] / 100);
  }
  $("corner").classList.toggle("big", sizes.map > 100);
  const log = $("chat-log");
  log.scrollTop = log.scrollHeight;
}
for (const row of document.querySelectorAll(".size")) {
  row.querySelectorAll("button").forEach((button, i) =>
    button.addEventListener("click", () => {
      const { size } = row.dataset;
      sizes[size] = SIZES[SIZES.indexOf(sizes[size]) + (i ? 1 : -1)] ?? sizes[size];
      save("sizes", sizes);
      showSizes();
    }),
  );
}
showSizes();

// ---------- The world map ----------

// What it shows: the part of the map you are in. In a meeting in the Barrows,
// it is always what is above ground, with you on top of the mound you were under.
function worldArea() {
  return game.map.barrows && game.state.phase === "meeting" ? partOf(game.map, 1, 1) : game.area;
}
function worldSpot(me) {
  const area = worldArea();
  if (inPart(area, me.x, me.y)) return me;
  const key = Object.keys(BROTHERS).find((k) => inPart(game.area, ...game.map.barrows.brothers[k].land));
  if (!key) return null; // The tunnels are under all of it.
  const [x, y] = game.map.barrows.brothers[key].mound;
  return { x, y: y - 2 }; // Clear of its name
}

function showWorld(open = $("world").hidden) {
  if (!game || game.you.task || game.you.visitor || !["lobby", "play", "meeting"].includes(game.state.phase)) open = false;
  if (open === !$("world").hidden) return;
  $("world").hidden = !open;
  if (!open) return;
  $("world-title").textContent = settingText("map", game.state.settings.map);
  closeOptions();
  closePlan();
  // On a small screen the map is bigger than that, so start where you are.
  const box = $("world-scroll");
  game.world = null;
  const area = worldArea();
  const { x, y } = worldSpot(game.state.players.find((p) => p.id === game.id)) ?? { x: area.left, y: area.top };
  const tile = sizeWorld();
  box.scrollTo((x - area.left) * tile - box.clientWidth / 2, (y - area.top) * tile - box.clientHeight / 2);
}
// Fits the map to the screen, and gives the size of a tile
function sizeWorld() {
  const box = $("world-scroll");
  const area = worldArea();
  const tile = Math.max(15, Math.min(60, box.clientWidth / area.width, box.clientHeight / area.height));
  const canvas = $("world-map");
  const ratio = devicePixelRatio || 1;
  const [width, height] = [Math.round(tile * area.width * ratio), Math.round(tile * area.height * ratio)];
  if (canvas.width !== width || canvas.height !== height) {
    [canvas.width, canvas.height] = [width, height];
    canvas.style.width = tile * area.width + "px";
    canvas.style.height = tile * area.height + "px";
    game.world = null;
  }
  return tile;
}
// The whole map, and the names of its buildings to go over the marks. Nobody
// else is on it.
function drawWorldPicture(width, height, tile) {
  const area = worldArea();
  const all = newCanvas(area.width * TILE * FINE, area.height * TILE * FINE);
  const a = all.getContext("2d");
  a.translate(-area.left * TILE * FINE, -area.top * TILE * FINE);
  a.drawImage(game.ground, 0, 0);
  for (const { x, y, sprite } of game.tall) a.drawImage(sprite, x * TILE * FINE, (y * TILE - 8) * FINE);
  const picture = newCanvas(width, height);
  const c = picture.getContext("2d");
  c.imageSmoothingQuality = "high";
  c.drawImage(all, 0, 0, width, height);
  c.fillStyle = "#1b171238"; // So that the names stand out
  c.fillRect(0, 0, width, height);
  return { picture, names: drawNames(width, height, tile) };
}
function drawNames(width, height, tile) {
  const names = newCanvas(width, height);
  const c = names.getContext("2d");
  const ratio = devicePixelRatio || 1;
  const size = Math.max(13 * ratio, Math.min(24 * ratio, tile * 0.95));
  c.font = Math.round(size) + "px Bold, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  const area = worldArea();
  const said = new Set(); // The tunnels are many rooms with one name.
  for (const part of game.map.rooms) {
    const { name } = part;
    if (said.has(name) || !inPart(area, part.left, part.top)) continue;
    said.add(name);
    const [left, right, top, bottom] = [part.left - area.left, part.right - area.left, part.top - area.top, part.bottom - area.top];
    const room = (right - left + 2) * tile;
    const lines = [];
    for (const word of name.split(" ")) {
      const longer = lines.length ? lines.at(-1) + " " + word : word;
      if (lines.length && c.measureText(longer).width <= room) lines[lines.length - 1] = longer;
      else lines.push(word);
    }
    const x = ((left + right + 1) / 2) * tile;
    lines.forEach((line, i) => {
      const y = ((top + bottom + 1) / 2) * tile + (i - (lines.length - 1) / 2) * size * 0.95;
      // Names near the edge stay on the map.
      const half = c.measureText(line).width / 2 + 4 * ratio;
      const at = Math.max(half, Math.min(width - half, x));
      c.strokeStyle = "#000";
      c.lineWidth = 4 * ratio;
      c.strokeText(line, at, y);
      c.fillStyle = "#ffe27a";
      c.fillText(line, at, y);
    });
  }
  return names;
}
for (const id of ["world-button", "meeting-world"]) $(id).addEventListener("click", () => showWorld());
$("world-close").addEventListener("click", () => showWorld(false));
$("world-map").addEventListener("click", (event) => walkOnMap(event, $("world-map")));

// ---------- The map table, and picking a place to teleblock ----------

function showPlan({ you }) {
  if (!you.canSabotage || you.sabotageWait > 0) game.choosing = false;
  const hunt = Boolean(game.state.race?.hunt);
  const high = hunt ? game.map.barrows.areas[0][3] : game.height; // Only what is above ground
  const mode = game.choosing ? "teleblock" : you.table ? "table" : null;
  $("plan").hidden = !mode;
  when("plan-mode", mode, () => {
    if (!mode) return;
    delete game.shown.plan;
    $("plan-title").textContent = mode === "table" ? "Map table" : hunt ? "Cave-in" : "Teleblock";
    $("plan-help").textContent =
      mode === "table"
        ? "How many people are in each room. It can't tell who they are, or whether they are alive."
        : hunt
          ? "Pick a mound. Nobody can dig into it or climb out for 12 seconds."
          : "Pick a place. Nobody can walk in or out of it for 9 seconds.";
    const map = $("plan-map");
    map.width = game.width * 8;
    map.height = high * 8;
    const c = map.getContext("2d");
    c.imageSmoothingEnabled = false;
    c.drawImage(game.minimap, 0, 0, game.width * MINI, high * MINI, 0, 0, map.width, map.height);
    c.fillStyle = "#1b171280";
    c.fillRect(0, 0, map.width, map.height);
    for (const spot of [...$("plan-board").children].slice(1)) spot.remove();
    for (const { name, left, top, right, bottom } of game.map.rooms) {
      const mound = hunt && Object.keys(BROTHERS).find((key) => name === key + "'s mound");
      if (mode === "teleblock" && (hunt ? !mound : !game.doors[name])) continue;
      const spot = document.createElement(mode === "table" ? "div" : "button");
      spot.dataset.room = name;
      spot.title = name;
      Object.assign(spot.style, {
        left: (100 * (left - 0.5)) / game.width + "%",
        top: (100 * (top - 0.5)) / high + "%",
        width: (100 * (right - left + 2)) / game.width + "%",
        height: (100 * (bottom - top + 2)) / high + "%",
      });
      if (mode === "teleblock") {
        spot.type = "button";
        spot.setAttribute("aria-label", hunt ? "Cave in " + name : "Teleblock the " + name);
        for (const event of ["pointerenter", "focus"]) spot.addEventListener(event, () => ($("plan-list").textContent = name));
        spot.addEventListener("click", () => {
          send({ type: "sabotage", kind: hunt ? "caveIn" : "teleblock", place: mound || name });
          game.choosing = false;
          $("plan").hidden = true;
          delete game.shown["plan-mode"];
        });
      }
      $("plan-board").append(spot);
    }
    $("plan-list").textContent = "";
  });
  if (mode !== "table") return;
  when("plan", you.table, () => {
    for (const spot of $("plan-board").querySelectorAll("[data-room]")) {
      const count = you.table[spot.dataset.room] ?? 0;
      spot.textContent = count || "";
      spot.classList.toggle("busy", count > 0);
    }
    const rooms = Object.entries(you.table).sort((a, b) => b[1] - a[1]);
    $("plan-list").textContent = rooms.map(([room, count]) => room + " " + count).join(", ") || "Nobody is in any of the rooms.";
  });
}

// The magic ball: everyone's heartbeat, or a flat line
function showVitals({ you, roster }) {
  $("vitals").hidden = !you.vitals;
  if (!you.vitals) {
    delete game.shown.vitals;
    return;
  }
  when("vitals", [you.vitals, roster.map((r) => [r.name, r.outfit, r.away])], () => {
    $("vitals-list").replaceChildren(
      ...you.vitals.map(({ id, alive, known }) => {
        const entry = roster.find((r) => r.id === id);
        const row = document.createElement("li");
        row.className = alive ? "alive" : known ? "dead known" : "dead"; // Red only for news
        const face = newCanvas(32, 24); // Head and shoulders
        drawPerson(face.getContext("2d"), spriteOf(entry.outfit), 0, 0);
        const text = document.createElement("div");
        const name = document.createElement("span");
        name.textContent = entry.name + (id === game.id ? " (you)" : "");
        const state = document.createElement("small");
        state.textContent = alive ? "Alive" : "Dead";
        const line = document.createElement("i");
        line.className = "pulse";
        text.append(name, state, line);
        row.append(face, text);
        return row;
      }),
    );
  });
}
function closeVitals() {
  if (!game || $("vitals").hidden) return;
  send({ type: "orb", on: false });
  $("vitals").hidden = true;
}
$("vitals-close").addEventListener("click", closeVitals);

// ---------- The bank ----------

const vault = { turn: 0, note: "" };
// Everything there is to put on, what is unlocked and what it takes
const vaultItems = () => [
  ...Object.entries(items).map(([key, { name, slot, how, twoHanded }]) => {
    const [done, needed] = itemProgress(key);
    return { slot, item: key, name, picture: gearPicture(key, myCrystalColor()), locked: done < needed, how: how + (needed > 1 ? " (" + done + " of " + needed + ")" : ""), twoHanded };
  }),
  ...Object.entries(titles).map(([key, { name, how }]) => {
    const [done, needed] = titleProgress(key);
    const far = done + " of " + needed;
    return { slot: "title", item: key, name, locked: done < needed, how: how + (needed > 1 ? " (" + far + ")" : ""), far };
  }),
  ...CAPE_NAMES.slice(1).map((name, i) => {
    const [done, needed] = capeProgress(i + 1);
    const how =
      name === "Fire Cape" ? "Win " + (needed === 1 ? "a game" : needed + " games") + " as a PKer"
      : name === "Quest Cape" ? "Unlock every weapon that doesn't need a code (" + done + " of " + needed + ")"
      : name === "Achievement Cape" ? "Enter a secret code in the Collection Log"
      : godCapes[name] ? godCapes[name].how + " (" + done + " of " + needed + ")"
      : name === "Max Cape" ? "Earn all " + needed + " skill capes (" + done + " of " + needed + ")"
      : "Finish " + needed + " " + name.toLowerCase() + " tasks (" + done + " of " + needed + ")";
    return { slot: "cape", item: i + 1, name: i < SKILLS.length ? name + " cape" : name, picture: capeIcon(i + 1), locked: done < needed, how };
  }),
];
// A cape from behind, as it looks on
const capeIcons = new Map();
function capeIcon(cape) {
  if (CAPES[CAPE_NAMES[cape]].pack) return capePicture(CAPES[CAPE_NAMES[cape]], myPackColor());
  if (!capeIcons.has(cape)) {
    const canvas = newCanvas(32, 32);
    const { color, trim, collar, badge, icon, hem, molten, torn, sign, rift, lava, quiver } = CAPES[CAPE_NAMES[cape]];
    const tools = pen(canvas.getContext("2d"));
    const { box, poly } = tools;
    if (rift) {
      drawVoidCape(tools, 0, -16);
      box(collar, 9, 1, 14, 2);
      outline(canvas);
      capeIcons.set(cape, canvas);
      return canvas;
    }
    if (quiver) {
      drawQuiver(tools, [10, 11], [25, 27], 6);
      outline(canvas);
      capeIcons.set(cape, canvas);
      return canvas;
    }
    const low = torn ? [[24, 31], [20, 27], [16, 31], [12, 27], [8, 31]] : [];
    poly(trim, [9, 2], [23, 2], [28, torn ? 27 : 30], ...low, [4, torn ? 27 : 30]);
    poly(color, [10, 3], [22, 3], [26, torn ? 26 : 28], ...low.map(([x, y]) => [x, y - 2.5]), [6, torn ? 26 : 28]);
    poly(shade(color, 0.68), [20, 4], [22, 3], [26, torn ? 26 : 28], [22, torn ? 26 : 28]);
    if (lava) drawLava(tools, 4, 25, (y) => [10 - (y - 3) * 0.17, 22 + (y - 3) * 0.17]), drawLavaHem(tools, [8, 16, 24], 28);
    else if (molten) for (const [x, y, w] of [[11, 7, 6], [15, 11, 7], [9, 15, 6], [16, 19, 7], [8, 23, 8]]) box("#ff8a1f", x, y, w, 2), box("#ffd23f", x + 1, y, w - 2, 1);
    else if (badge) drawBadge(tools, badge, 11, 9);
    else drawIcon(tools, icon, sign ?? trim, 12, torn ? 11 : 9);
    hem?.forEach((shown, i) => box(shown, 7 + i * 2.6, 23, 3, 3));
    box(collar ?? trim, 9, 2, 14, 2);
    outline(canvas);
    capeIcons.set(cape, canvas);
  }
  return capeIcons.get(cape);
}
// The rows of slots in the bank and the Collection Log
function fillSlots(place, all, make) {
  for (const [list, slot] of [["weapons", "weapon"], ["shields", "shield"], ["hats", "hat"], ["neck", "neck"], ["bodies", "body"], ["gloves", "gloves"], ["boots", "boots"], ["capes", "cape"], ["titles", "title"]]) {
    $(place + "-" + list).replaceChildren(...all.filter((one) => one.slot === slot).map(make));
  }
}
function slotButton(name, picture, locked, about, far) {
  const button = document.createElement("button");
  const canvas = newCanvas(32, 32);
  button.type = "button";
  if (picture) {
    show(canvas, picture);
    button.append(canvas);
  } else {
    // A title
    const small = document.createElement("small");
    small.textContent = locked ? far : "Unlocked";
    button.append(name, small);
  }
  button.className = locked ? "locked" : "";
  button.setAttribute("aria-label", name + (locked ? ", locked" : ""));
  button.title = about;
  return button;
}
function showVault({ you, roster }) {
  $("vault").hidden = !you.atBank;
  if (!you.atBank) {
    delete game.shown.vault;
    vault.note = "";
    return;
  }
  const { gear, outfit } = roster.find((r) => r.id === game.id);
  when("vault", [gear, outfit, saved("collectionLog"), vault.turn, vault.note], () => {
    paint($("vault-view"), outfit, TURNS[vault.turn]);
    const all = vaultItems();
    $("vault-worn").replaceChildren(
      ...["cape", "hat", "neck", "body", "gloves", "boots", "weapon", "shield", "title"].map((slot) => {
        const on = all.find((one) => one.slot === slot && one.item === gear[slot]);
        const both = slot === "shield" && all.some((one) => one.item === gear.weapon && one.twoHanded);
        const row = document.createElement("li");
        const what = document.createElement("small");
        what.textContent = on ? on.name : both ? "Both hands are full" : "Nothing";
        row.append({ cape: "Cape", hat: "Hat", neck: "Neck", body: "Body", gloves: "Gloves", boots: "Boots", weapon: "Weapon", shield: "Shield", title: "Title" }[slot], what);
        return row;
      }),
    );
    fillSlots("vault", all, ({ slot, item, name, picture, locked, how, twoHanded, far }) => {
      const on = gear[slot] === item;
      const about = locked ? name + ". To unlock: " + how + "." : name + (twoHanded ? " (two-handed)" : "");
      const button = slotButton(name, picture, locked, about, far);
      button.setAttribute("aria-pressed", String(on));
      button.addEventListener("click", () => {
        vault.note = about;
        if (!locked) {
          send({ type: "wield", slot, item: on ? (slot === "cape" ? 0 : null) : item });
          if (slot === "cape") vault.turn = on ? 0 : 2; // To see it
          else if (vault.turn === 2) vault.turn = 0;
        }
        showVault(game.state);
      });
      return button;
    });
    $("vault-note").textContent = vault.note || "Click something to put it on, or again to take it off. Click a dark one to see how to unlock it.";
  });
}
function closeVault() {
  if (!game || $("vault").hidden) return;
  send({ type: "bank", on: false });
  $("vault").hidden = true;
}
$("vault-close").addEventListener("click", closeVault);
for (const [id, step] of [["vault-left", 3], ["vault-right", 1]]) {
  $(id).addEventListener("click", () => {
    vault.turn = (vault.turn + step) % 4;
    showVault(game.state);
  });
}

function closePlan() {
  closeVitals();
  closeVault();
  if (!game || $("plan").hidden) return;
  if (game.choosing) game.choosing = false;
  else send({ type: "table", on: false });
  $("plan").hidden = true;
  delete game.shown["plan-mode"];
}
$("plan-close").addEventListener("click", closePlan);
function chooseTeleblock() {
  game.choosing = !game.choosing;
  showPlan(game.state);
}

// ---------- Roofs ----------

const within = (b, x, y) => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
// The roof that hides a tile, if any. Doorways and the front wall stay in view.
function roofOver(x, y) {
  return game.buildings.find(
    (b) => b.shown > 0.5 && within(b, x, y) && y < b.bottom && !game.doors[b.name]?.some(([dx, dy]) => dx === x && dy === y),
  );
}

// Splits what someone says into lines to go over their head
function wrap(text) {
  const lines = [""];
  for (const word of text.match(/\S{1,24}/g) ?? []) {
    if (lines.at(-1) && lines.at(-1).length + word.length >= 26) lines.push("");
    lines.push((lines.pop() + " " + word).trim());
  }
  return lines;
}
const SAID_FOR = 5000;

// Where someone is, or where they fell just now
function spotOf(id, now) {
  const player = game.players.get(id);
  return player ? position(player, now) : game.state.bodies.find((b) => b.id === id);
}

// Where to draw a player: along this tick's route, spread over one tick.
function position(player, now) {
  const legs = player.route.length - 1;
  if (legs === 0) return { x: player.route[0][0], y: player.route[0][1], moving: false };
  // A frame's timestamp can be slightly older than the tick that just arrived.
  const progress = Math.max(0, Math.min(1, (now - player.start) / game.tickMs)) * legs;
  const leg = Math.min(Math.floor(progress), legs - 1);
  const [ax, ay] = player.route[leg];
  const [bx, by] = player.route[leg + 1];
  const part = progress - leg;
  const moving = part < 1 && Math.hypot(bx - ax, by - ay) > 0.01;
  if (moving && !(player.emote?.kind in SPEC_HITS) && !striking(player, now)) {
    if (Math.abs(bx - ax) > 0.01) player.dir = bx > ax ? "right" : "left";
    else player.dir = by > ay ? "down" : "up";
  }
  return { x: ax + (bx - ax) * part, y: ay + (by - ay) * part, moving };
}

// The picture for a player who is drawn at x, y. Their stride goes by the
// ground they cover, and a tick that arrives a little late does not stop them.
function walking(player, x, y, moving, now) {
  const [lastX, lastY] = player.last ?? [x, y];
  player.gone = (player.gone ?? 0) + Math.hypot(x - lastX, y - lastY);
  player.last = [x, y];
  if (moving) {
    player.moved = now;
    player.running = player.route.length > 2;
  }
  const going = now - (player.moved ?? -Infinity) < 120;
  if (!going) player.gone = 0; // Set off on the same foot every time.
  // They are drawn acting it out, and special attacks start before the last step is quite done.
  if (player.emote && (!going || player.emote.kind in SPEC_HITS)) return null;
  if (striking(player, now)) return null;
  return spriteOf(player.outfit, player.dir, going ? player.gone : null, player.running);
}

// ---------- Drawing ----------

const view = $("view");
let mouse = null; // Where it last was over the map: { clientX, clientY }
let zoom = Math.round(Number(saved("zoom"))) || 0; // Steps in or out from normal
let camera = { x: 0, y: 0, scale: 3 }; // Top left in map pixels, and zoom

function nameOver(c, text, x, y, color, ratio) {
  c.textAlign = "left";
  c.fillStyle = "#000";
  c.fillText(text, x + ratio, y + ratio);
  c.fillStyle = color;
  c.fillText(text, x, y);
  c.textAlign = "center";
}
function draw(now) {
  if (!game) return;
  requestAnimationFrame(draw);
  if (game.state.scene || game.victory) {
    playScene(now);
    return;
  }
  const ratio = devicePixelRatio || 1;
  const width = Math.round(innerWidth * ratio);
  const height = Math.round(innerHeight * ratio);
  if (view.width !== width || view.height !== height) {
    view.width = width;
    view.height = height;
  }
  const c = view.getContext("2d");
  c.imageSmoothingEnabled = false;
  const real = now;
  now = clock(now); // Slower in a final kill cam
  const cam = holding() ? game.killCam : null;

  // Nobody is a ghost before they have finished dying, where that can be seen.
  const dies = ({ id, ghost }) => ghost && (game.state.arena || holding()) && now - (game.deaths.get(id) ?? -Infinity) < DEATH_LENGTH * 1000;
  // Lightning shows everyone for half a second, however late the next tick is.
  const gone = game.state.weather?.flash && !flashing(real) ? ({ x, y }) => !inSight(Math.round(x), Math.round(y)) : () => false;
  const people = [...game.players.values()].map((player) => ({ player, ...position(player, now) })).filter((p) => p.player.id === game.id || !gone(p));
  const me = people.find((p) => p.player.id === game.id);

  // Even zoom keeps the pixels square: about 15 tiles down the screen's
  // short side, fewer on a phone so that fingers can hit them, or more if the
  // host lets players see farther. Scrolling changes it from there.
  const vision = game.state.settings[game.you.imposter ? "imposterVision" : "vision"];
  const across = Math.max(matchMedia("(pointer: coarse)").matches ? 11 : 15, vision * 2 - 3);
  const normal = Math.max(1, Math.round(Math.min(width, height) / (across * TILE * FINE)));
  zoom = Math.max(Math.ceil(normal / 2) - normal, Math.min(normal + 1, zoom));
  const scale = cam ? camScale(cam, (normal + zoom) * FINE, width, height, real) : (normal + zoom) * FINE;
  // The camera glides after you, so the ground does not jerk under the mouse.
  // The kill that ends the game is shown to everyone.
  const eye = game.eye;
  const focus = holding() ? game.lastKill : me;
  if (!eye || Math.hypot(focus.x - eye.x, focus.y - eye.y) > (focus === me ? 5 : 10)) game.eye = { x: focus.x, y: focus.y, at: real };
  else {
    const catchUp = 1 - Math.exp(-Math.max(0, real - eye.at) / 140);
    game.eye = { x: eye.x + (focus.x - eye.x) * catchUp, y: eye.y + (focus.y - eye.y) * catchUp, at: real };
  }
  const { area } = game;
  const follow = (tile, screen, first, tiles) => {
    const span = screen / scale;
    const size = tiles * TILE;
    if (span >= size) return first * TILE + (size - span) / 2;
    return Math.max(first * TILE, Math.min(first * TILE + size - span, (tile + 0.5) * TILE - span / 2));
  };
  const shake = cam ? camShake(cam, now) : [0, 0];
  camera = { x: follow(game.eye.x, width, area.left, area.width) + shake[0], y: follow(game.eye.y, height, area.top, area.height) + shake[1], scale };
  if ($("prayers").classList.contains("close")) {
    // Just below your character, or above if he stands below you. They go by the
    // tile you are heading for, so that they hold still to be clicked.
    const [column, row] = game.players.get(game.id).route.at(-1);
    const tile = (TILE * scale) / ratio;
    const middle = (n, screen, first, tiles) => (((n + 0.5) * TILE - follow(n, screen, first, tiles)) * scale) / ratio;
    const [x, y] = [middle(column, width, area.left, area.width), middle(row, height, area.top, area.height)];
    const { offsetWidth: w, offsetHeight: h } = $("prayers");
    const enemy = game.state.boss ?? game.state.race?.foes.find((f) => f.id === game.id);
    const top = enemy?.y > row ? Math.max(y - 2.2 * tile - h, $("boss").getBoundingClientRect().bottom + 6) : Math.min(y + 1.2 * tile, innerHeight - h - 8);
    $("prayers").style.left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)) + "px";
    $("prayers").style.top = top + "px";
  }
  const sx = (x) => Math.round((x - camera.x) * scale);
  const sy = (y) => Math.round((y - camera.y) * scale);

  c.fillStyle = game.map.barrows ? "#0b0a08" : "#2c5a20";
  c.fillRect(0, 0, width, height);
  c.drawImage(game.ground, sx(0), sy(0), game.width * TILE * scale, game.height * TILE * scale);

  if (game.map.barrows) {
    // Only the part you are in
    c.fillStyle = "#0b0a08";
    const [a, b, d, e] = [sx(area.left * TILE), sy(area.top * TILE), sx((area.left + area.width) * TILE), sy((area.top + area.height) * TILE)];
    for (const [x, y, w, h] of [[0, 0, width, b], [0, e, width, height - e], [0, 0, a, height], [d, 0, width - d, height]]) if (w > 0 && h > 0) c.fillRect(x, y, w, h);
  }

  // The tile under the mouse, which is where a click will go
  const hover = mouse && !cam && $("options").hidden ? tileAt(mouse) : null;
  const foeUnder = hover && foeAt(hover);
  const pointed = foeUnder ? { verb: "Attack", name: foeUnder.name, ...position(foeUnder, now) } : hover && thingAt(hover);
  if (hover) {
    const { x, y } = pointed ?? hover;
    const wide = pointed?.wide ?? 0; // Tiles more each way
    c.fillStyle = pointed ? "#00ffff30" : "#ffffff26";
    if (!foeUnder) c.fillRect(sx((Math.floor(x) - wide) * TILE), sy((Math.floor(y) - wide) * TILE), (1 + 2 * wide + (pointed?.more ?? 0)) * TILE * scale, (1 + 2 * wide) * TILE * scale);
  }

  drawTracks(c, game.state.tracks, { sx, sy, scale, since: real - game.heardAt });

  if (game.aim && now - game.aim.at > 1500) game.aim = null;
  const goal = game.aim ? [game.aim.x, game.aim.y] : game.you.goal;
  if (goal) {
    const [x, y] = goal;
    c.strokeStyle = "#ffff00";
    c.lineWidth = scale;
    c.strokeRect(sx(x * TILE) + scale, sy(y * TILE) + scale, 14 * scale, 14 * scale);
  }

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // The roof comes off the building you are in.
  const fade = Math.min(1, (now - (game.drawnAt ?? 0)) / 180);
  game.drawnAt = now;
  for (const b of game.buildings) {
    const off = !game.state.settings.roofs || within(b, Math.round(focus.x), Math.round(focus.y));
    b.shown = off ? Math.max(0, b.shown - fade) : Math.min(1, b.shown + fade);
  }
  // The energy pools glow and bubble while there is something in them for you.
  if (game.you.poolReady) {
    for (const { x, y } of game.pools) drawPool(c, sx(x * TILE), sy(y * TILE), scale / FINE, still ? 0 : now / 1000);
  }
  if (game.state.race?.hunt) {
    const { brothers } = game.map.barrows;
    const at = ([x, y]) => [sx(x * TILE), sy(y * TILE), scale / FINE];
    for (const { passage } of Object.values(brothers)) if (inPart(area, ...passage)) drawPassage(c, ...at(passage));
    const { caveIn } = game.state.race;
    if (caveIn) for (const [x, y] of [[brothers[caveIn.key].mound[0], brothers[caveIn.key].mound[1] - 1], brothers[caveIn.key].stairs]) if (inPart(area, x, y)) drawRubble(c, ...at([x, y]));
  }
  const { boss } = game.state;
  const kbd = boss && game.boss && { x: sx((boss.x - 1) * TILE), y: sy((boss.y - 1) * TILE), unit: scale / FINE, flip: game.boss.flip, form: boss.form, kind: boss.kind };
  const breath = kbd && game.boss.breath;
  const jadAttack = kbd && game.boss.attack;
  const jadLeft = jadAttack && (still ? (jadAttack.landed ? -9 : 1.2) : (jadAttack.landsAt - now) / 1000); // Seconds until it lands
  const breathAt = breath && [sx((breath.x - 1) * TILE), sy((breath.y - 1) * TILE), 3 * TILE * scale];
  if (kbd) for (const cloud of boss.clouds) drawVenom(c, sx((cloud.x - 1) * TILE), sy((cloud.y - 1) * TILE), 3 * TILE * scale, scale / FINE, still ? 0 : now / 1000, cloud.left);
  if (breath && breath.burstAt === null) drawBreathWarning(c, breath.kind, ...breathAt, still ? 0 : now / 1000);
  // Back to front, so nearer things cover farther ones.
  // You go on top of anyone sharing your tile, or as good as, so that you can
  // always find yourself. That is only on your own screen.
  const self = people.find(({ player }) => player.id === game.id);
  const onTop = self && Math.max(...people.filter((p) => Math.abs(p.x - self.x) < 0.5 && Math.abs(p.y - self.y) < 0.5).map((p) => p.y)) + 0.005;
  const things = [
    ...game.tall.filter(({ x, y }) => inPart(area, x, y)).map(({ x, y, sprite }) => ({ x, y, sprite })),
    ...(game.state.race?.you?.doors ?? []).map(([x, y]) => ({ x, y, locked: true })),
    ...(game.state.race?.you?.puzzles ?? []).map(([x, y]) => ({ x, y, locked: true, puzzle: true })),
    ...[...(game.race?.foes.values() ?? [])].map((foe) => ({ ...position(foe, now), foe })),
    ...game.state.bodies.filter((body) => !gone(body)).map(({ id, x, y }) => {
      const age = (now - game.deaths.get(id)) / 1000;
      const outfit = age < DEATH_LENGTH && !still && game.state.roster.find((r) => r.id === id)?.outfit;
      const dying = (outfit || outfit === 0) && { sprite: spriteOf(outfit, age < 0 ? game.players.get(id)?.dir : undefined), age };
      return { x, y: y - 0.01, sprite: tallSprites.grave, dying };
    }),
    ...people.filter(({ player }) => !(cam && player.ghost) && (still || !dies(player))).map(({ x, y, moving, player }) => ({
      x,
      y,
      depth: player.id === game.id ? onTop : y,
      player,
      sprite: walking(player, x, y, moving, now),
    })),
    ...[...game.visitors.values()].map((v) => {
      const { x, y } = position(v, now);
      const hop = still ? 0 : Math.abs(Math.sin(now / 260)) * (v.kind === "genie" ? 3 : v.kind === "frogs" ? 5 : 1);
      return { x, y, sprite: visitorSprite(v.kind), visitor: { hop } };
    }),
    ...game.splashes.filter(({ at }) => now - at < SPLASH_SHOWS * 1000).map(({ x, y, at }) => ({ x, y: y + 0.01, splash: (now - at) / 1000 })),
    ...(kbd ? [{ x: boss.x, y: boss.y + 1, kbd }] : []),
    ...(kbd ? [...game.boss.storms.values()].map((storm) => ({ ...position(storm, now), storm, depth: Math.max(storm.y, boss.y + 1) + 0.1 })) : []),
    ...game.buildings.filter((b) => b.shown > 0).map((b) => ({ x: b.left, y: b.bottom - 0.5, roof: b })),
  ].sort((a, b) => (a.depth ?? a.y) - (b.depth ?? b.y));
  for (const { x, y, sprite, player, dying, roof, visitor, splash, kbd: dragon, foe, locked, puzzle, storm } of things) {
    if (storm) {
      drawTornado(c, sx(x * TILE), sy(y * TILE), scale / FINE, still ? 0 : now / 1000 + storm.id);
      continue;
    }
    if (locked) {
      const sideways = game.map.objects[y - 1][x] === "#" || game.map.objects[y + 1][x] === "#"; // In a passage going left and right
      drawLockedDoor(c, sx(x * TILE), sy(y * TILE), scale / FINE, sideways, puzzle);
      continue;
    }
    if (foe) {
      drawFoe(c, foe, people.find((p) => p.player.id === foe.id), x, y, { sx, sy, unit: scale / FINE, now, still });
      continue;
    }
    if (dragon) {
      drawBoss(c, {
        ...dragon,
        kind: boss.kind,
        attack: jadAttack && { kind: jadAttack.kind, left: jadLeft },
        seconds: still ? 0 : now / 1000,
        age: still ? 9 : (now - game.boss.landed) / 1000,
        breathing: breath?.kind,
        leaving: boss.ending,
        form: boss.form,
        up: still ? Number(!boss.under) : (boss.under ? 1 - Math.min(1, (now - game.boss.moved) / 1000 / ZULRAH_DIVES) : Math.min(1, (now - game.boss.moved) / 1000 / ZULRAH_DIVES)),
        lash: breath?.kind === "tail" ? (breath.burstAt === null ? 1 : 0) : 0,
        ending: game.boss.endedAt === null ? 0 : (now - game.boss.endedAt) / 1000,
      });
      continue;
    }
    if (roof) {
      c.globalAlpha = roof.shown;
      const { width: w, height: h } = roof.roof;
      c.drawImage(roof.roof, sx(roof.left * TILE - ROOF_EDGE / FINE_ROOF), sy(roof.top * TILE), (w / FINE_ROOF) * scale, (h / FINE_ROOF) * scale);
      continue;
    }
    const enemy = boss ?? (player && (game.race?.foes.get(player.id) ?? (game.state.arena && player.lungeAt ? (spotOf(player.lungeAt, now) ?? undefined) : player.dummy)));
    const swing = player && enemy && !still && !striking(player, now) ? Math.sin(Math.PI * Math.min(1, (now - (player.swungAt ?? -Infinity)) / 380)) * 4 : 0;
    const toward = swing > 0.1 ? Math.hypot(enemy.x - x, enemy.y - y) || 1 : 1; // A lunge at him with each blow
    const left = sx(x * TILE + (swing * (enemy ? enemy.x - x : 0)) / toward);
    const top = sy(y * TILE + (swing * (enemy ? enemy.y - y : 0)) / toward - 8 - (player || visitor || splash !== undefined ? 2 : 0));
    if (left > width || top > height || left < -16 * scale || top < -24 * scale) continue;
    c.globalAlpha = player?.ghost ? 0.45 : 1;
    if (splash !== undefined) {
      drawSplash(c, still ? 0.3 : splash, left, top, scale / FINE);
      continue;
    }
    if (dying) {
      drawDeath(c, dying.sprite, left, top, scale, dying.age, game.state.arena ? null : 99);
      continue;
    }
    if (player || visitor) {
      c.fillStyle = "#0004";
      c.fillRect(left + 2.5 * scale, top + 22 * scale, 11 * scale, 2.5 * scale);
      c.fillRect(left + 3.5 * scale, top + 21.5 * scale, 9 * scale, 3.5 * scale);
    }
    if (player && game.state.arena && !player.ghost) drawTeamRing(c, player, left, top, scale);
    if (player && !sprite) {
      const { kind, start } = striking(player, now) ?? player.emote;
      const seconds = still ? 0.3 : Math.max(0, now - start) / 1000;
      const { sprite: acting, lift } = emoting(player.outfit, kind, seconds, player.dir);
      drawPerson(c, acting, left, top - Math.round(lift) * (scale / FINE), scale / FINE);
      drawAround(c, player.outfit, kind, seconds, left, top - Math.round(lift) * (scale / FINE), scale / FINE);
      if (!still) drawParticles(c, player.outfit, "down", now / 1000 + player.id, left, top, scale / FINE);
      c.globalAlpha = 1;
    } else if (player || visitor) {
      drawPerson(c, sprite, left, top - Math.round(visitor?.hop ?? 0) * (scale / FINE), scale / FINE);
      if (player && !still) drawParticles(c, player.outfit, player.dir, now / 1000 + player.id, left, top, scale / FINE);
    } else if (sprite === tallSprites[DUMMY_LETTER]) drawDummy(c, sprite, x, y, left, top, { scale, now, still });
    else c.drawImage(sprite, left, top, 16 * scale, 24 * scale);
    if (player?.frozenAt) drawIce(c, still ? 2 : (now - player.frozenAt) / 1000, left, top, scale / FINE);
  }

  c.globalAlpha = 1;
  if (breath && breath.burstAt !== null) {
    const [bx, by, size] = breathAt;
    const age = still ? 0.5 : (now - breath.burstAt) / 1000;
    if (breath.kind === "tail") drawTailSlam(c, kbd, bx + size / 2, by + size / 2, age);
    if (breath.kind === "crystal") drawSpikes(c, bx, by, size, kbd.unit, age);
    else drawBreath(c, breath.kind, breath.kind === "tail" ? [] : kbd.form ? [[kbd.x + (48 + (kbd.flip ? -1 : 1) * (ZULRAH_MOUTH[0] - 48 - KBD.left)) * kbd.unit, kbd.y + (94 + ZULRAH_MOUTH[1] - KBD.floor) * kbd.unit]] : kbdMouths(kbd), bx + size / 2, by + size / 2, size, kbd.unit, still ? 0.9 : (now - breath.burstAt) / 1000);
  }
  if (jadAttack && !still) {
    if (jadAttack.kind === "ranged" && !kbd.form) drawSlam(c, kbd, JAD_THROW - jadLeft);
    for (const id of jadAttack.on) {
      const at = spotOf(id, now);
      if (at) drawJadShot(c, jadAttack.kind, kbd, sx((at.x + 0.5) * TILE), sy(at.y * TILE + 2), jadLeft, shotColors(boss.kind, kbd.form));
    }
  }
  for (const { id, blocked, at, amount = 33, color } of (kbd && game.boss.strikes) || []) {
    const spot = spotOf(id, now);
    if (spot) drawHit(c, blocked ? 0 : amount, sx((spot.x + 0.5) * TILE), sy(spot.y * TILE + 4), kbd.unit * 0.9, (now - at) / 1000, false, color);
  }
  if (kbd) for (const { amount, at, dx, dy } of game.boss.hits) if (now >= at) drawHit(c, amount, kbd.x + (48 + dx) * kbd.unit, kbd.y + (34 + dy) * kbd.unit, kbd.unit, (now - at) / 1000);

  // Your fight with a brother: what he throws, and the hits on you both
  if (game.race) {
    const foe = game.race.foes.get(game.id);
    const his = foe && position(foe, now);
    const spot = (at) => [sx((at.x + 0.5) * TILE), sy(at.y * TILE + 2)];
    for (const each of game.race.foes.values()) {
      const age = (now - each.struckAt) / 1000;
      const them = people.find((p) => p.player.id === each.id);
      if (them && !still && age < SHOT_FLIES && ["Ahrim", "Karil"].includes(each.key)) drawBrotherShot(c, each.key, ...spot(position(each, now)), ...spot(them), scale / FINE, age);
    }
    for (const { on, amount, at, dx } of game.race.hits) {
      const where = on === "you" ? me : his;
      const age = (now - at) / 1000;
      if (where && age >= 0 && age < 1.2) drawHit(c, amount, sx((where.x + 0.5) * TILE) + dx * (scale / FINE), sy(where.y * TILE + 3), (scale / FINE) * 0.8, age);
    }
    const health = game.state.race.you?.health ?? 99;
    if (foe || health < 99) drawHealthBar(c, (100 * health) / 99, sx((me.x + 0.5) * TILE), sy(me.y * TILE - 12), scale / FINE);
  }

  // Special attacks, and the hits over whoever got them
  const strikes = [...game.players.values()].flatMap((player) => {
    const strike = striking(player, now);
    return strike ? [{ by: player.id, kind: strike.kind, hits: [], at: strike.start, enemy: (!boss && game.race?.foes.get(player.id)) || game.players.get(strike.target) || strike }] : [];
  });
  for (const { by, target, kind, hits, best, at, enemy } of [...game.specs, ...strikes]) {
    const attacker = game.players.get(by);
    c.globalAlpha = attacker?.ghost ? 0.45 : 1;
    const age = (now - at) / 1000;
    if ((enemy || attacker?.emote?.kind === kind) && !(kind in SHOT) && !["voidwaker", "whip", "flick"].includes(kind) && !still) {
      const { x, y } = position(attacker, now);
      if (!roofOver(Math.round(x), Math.round(y))) ({ claws: drawClawing, dds: drawSwipes, godsword: drawJudgement, scythe: drawReap, scimitar: drawSever }[kind] ?? ((c, ...rest) => drawBasic(c, kind, ...rest)))(c, age, sx(x * TILE), sy(y * TILE - 10), scale / FINE, attacker.dir);
    }
    const player = game.players.get(target);
    if (!player && !enemy) continue;
    const { x, y } = enemy ? (enemy.route ? position(enemy, now) : enemy) : position(player, now);
    if (roofOver(Math.round(x), Math.round(y))) continue;
    if ((kind in SHOT || kind === "whip" || kind === "flick") && attacker && !still) {
      const from = position(attacker, now);
      const spots = [from.x, from.y, x, y].map((n, i) => (i % 2 ? sy(n * TILE - 10) : sx(n * TILE)));
      if (!roofOver(Math.round(from.x), Math.round(from.y))) ({ shadow: drawSun, twistedbow: drawTwistedArrow, bowfa: drawCrystalArrow, blowpipe: drawDart, trident: drawSwampBolt, darkbow: drawDragonArrows, shortbow: drawSnapshot, loose: (c, ...rest) => drawPlainArrow(c, kind, ...rest), nip: (c, ...rest) => drawPlainArrow(c, kind, ...rest), whip: drawLash, flick: drawLash, cast: drawIceBolt, hex: (c, ...rest) => drawIceBolt(c, ...rest, "hex"), bolt: drawBolt, zaryte: drawBolt })[kind](c, age, ...spots, scale / FINE, attacker.dir, kind === "whip" || kind === "zaryte");
    }
    if (kind === "voidwaker" && !still) drawVoid(c, age, sx(x * TILE), sy(y * TILE - 10), scale / FINE);
    hits.forEach((hit, i) => {
      const since = age - SPEC_HITS[kind][i] * SPEC_SECONDS;
      if (since < 0 || since >= 1.2) return;
      const [a, b] = HIT_SPOTS[hits.length][i];
      drawHit(c, hit, sx(x * TILE + 8 + a), sy(y * TILE + 3 + b), (scale / FINE) * 0.75, since, best[i]);
    });
  }
  for (const { x, y, amount, best, at, i, of } of game.dummyHits ?? []) {
    if (now < at || roofOver(x, y)) continue;
    const [a, b] = HIT_SPOTS[of][i];
    drawHit(c, amount, sx(x * TILE + 8 + a), sy(y * TILE + 3 + b), (scale / FINE) * 0.75, (now - at) / 1000, best);
  }
  c.globalAlpha = 1;

  if (fighting() || (game.state.arena && holding())) drawArena(c, people, { sx, sy, unit: scale / FINE, now });

  // Doors that a PKer has teleblocked
  for (const [x, y] of game.state.teleblock?.doors ?? []) {
    const [a, b, w, h] = [sx(x * TILE), sy(y * TILE - 6), 16 * scale, 22 * scale];
    c.fillStyle = "#7a2fd0a0";
    c.fillRect(a, b, w, h);
    for (let i = 0; i < 6; i++) {
      const up = still ? i / 6 : (i / 6 + now / 1800) % 1;
      c.fillStyle = i % 2 ? "#e3c2ff" : "#b06bff";
      c.fillRect(a + ((i * 5 + 1) % 14) * scale, b + (1 - up) * (h - 3 * scale), 1.5 * scale, 3 * scale);
    }
    c.fillStyle = "#e3c2ff";
    for (const edge of [a, a + w - scale]) c.fillRect(edge, b, scale, h);
  }

  const { weather } = game.state;
  if (weather) drawWeather(c, weather, { sx, sy, scale, width, height, me, now: still ? 0 : now });

  // Yellow arrows over the places you still have tasks, and red ones over
  // whatever needs putting right.
  const left = activitiesLeft();
  const bob = Math.round(Math.sin(now / 200) * 4) / 2;
  const broken = (game.state.sabotage?.left ?? []).map(([x, y]) => ({ x, y, high: true, color: "#ff4a3a" }));
  const marked = game.map.barrows ? raceMarks() : game.stations.filter(({ kind }) => left.includes(kind));
  const isBroken = ({ x, y }) => broken.some((b) => b.x === x && b.y === y);
  for (const { x, y, high, color: arrow = "#ffd23f" } of [...marked.filter((s) => !isBroken(s)), ...broken]) {
    for (const [color, grow] of [
      ["#000", 0.5],
      [arrow, 0],
    ]) {
      c.fillStyle = color;
      const at = (dx, dy, w, h) =>
        c.fillRect(sx(x * TILE + dx - grow), sy(y * TILE + dy + bob - grow - (high ? 7 : 0)), (w + 2 * grow) * scale, (h + 2 * grow) * scale);
      at(6.5, -9, 3, 4);
      for (let i = 0; i < 7; i++) at(4.5 + i / 2, -5 + i / 2, 7 - i, 0.5);
    }
  }

  // Darken every tile you cannot see. The server never sends who is there.
  const { sight } = game.state;
  if (sight && !flashing(real)) {
    const self = game.state.players.find((p) => p.id === game.id);
    const reach = (sight.length - 1) / 2;
    c.fillStyle = unseenColor(weather);
    const firstX = Math.floor(camera.x / TILE);
    const firstY = Math.floor(camera.y / TILE);
    const seen = (x, y) => sight[y - self.y + reach]?.[x - self.x + reach] === "1";
    // A roof is lit all over if you can see any of its walls.
    const lit = new Map();
    for (const b of game.buildings) {
      if (b.shown <= 0.5) continue;
      let any = false;
      for (let x = b.left; x <= b.right && !any; x++) any = seen(x, b.top) || seen(x, b.bottom);
      for (let y = b.top; y <= b.bottom && !any; y++) any = seen(b.left, y) || seen(b.right, y);
      for (let y = b.top; y < b.bottom; y++) for (let x = b.left; x <= b.right; x++) lit.set(y * game.width + x, any);
    }
    for (let y = firstY; sy(y * TILE) < height; y++) {
      for (let x = firstX; sx(x * TILE) < width; x++) {
        if (lit.get(y * game.width + x) ?? seen(x, y)) continue;
        const left = sx(x * TILE);
        const top = sy(y * TILE);
        c.fillRect(left, top, sx((x + 1) * TILE) - left, sy((y + 1) * TILE) - top);
      }
    }
  }

  if (weather && !still) drawFlash(c, width, height, real);

  // Names go on last so nothing covers them.
  c.font = Math.round(18 * ratio) + "px RS, sans-serif";
  c.textAlign = "center";
  const names = []; // Over everyone's titles, so that no title hides one
  const stacks = new Map(); // How many stand on each tile, so that all their names can be read
  for (const { x, y, player, moving } of people) {
    if (roofOver(Math.round(x), Math.round(y))) continue;
    const spot = x + "," + y;
    const under = moving ? 0 : (stacks.get(spot) ?? 0);
    if (!moving) stacks.set(spot, under + 1);
    const tx = sx((x + 0.5) * TILE);
    const ty = sy(y * TILE - 14.5) - under * 18 * ratio;
    const title = titleOf(player);
    const wide = c.measureText(player.name).width;
    const from = tx - (wide + c.measureText(title).width) / 2;
    if (title) nameOver(c, title, from + wide, ty, player.titleColor, ratio);
    names.push([player.name, from, ty]);
    if (player.prayer) {
      const talk = player.said && now - player.said.at <= SAID_FOR ? player.said.lines.length * 19 * ratio : 0;
      drawOverhead(c, player.prayer, tx, ty - 26 * ratio - talk, 1.1 * ratio);
    }
    if (!player.said || now - player.said.at > SAID_FOR) continue;
    // What they last said, in yellow over their name
    c.font = Math.round(20 * ratio) + "px Bold, sans-serif";
    player.said.lines.forEach((line, i, { length }) => {
      const up = ty - (length - i) * 19 * ratio - 2 * ratio;
      c.fillStyle = "#000";
      c.fillText(line, tx + ratio, up + ratio);
      c.fillStyle = "#ffff00";
      c.fillText(line, tx, up);
    });
    c.font = Math.round(18 * ratio) + "px RS, sans-serif";
  }
  c.font = Math.round(18 * ratio) + "px RS, sans-serif";
  for (const [name, x, y] of names) nameOver(c, name, x, y, "#ffff00", ratio);

  if (game.mark && now - game.mark.at < 500) {
    const size = 6 * ratio * (1 - (now - game.mark.at) / 500) + 2 * ratio;
    const { x, y, color } = game.mark;
    c.lineWidth = 3 * ratio;
    c.strokeStyle = color;
    c.beginPath();
    c.moveTo(x - size, y - size);
    c.lineTo(x + size, y + size);
    c.moveTo(x + size, y - size);
    c.lineTo(x - size, y + size);
    c.stroke();
  }

  if (pointed) {
    // What a click will do, beside the mouse
    const { x, y } = hover.screen;
    const verb = pointed.verb + " ";
    c.textAlign = "left";
    const both = c.measureText(verb + pointed.name).width;
    const at = Math.min(x + 14 * ratio, width - both - 4 * ratio);
    for (const [text, dx, color] of [[verb, 0, "#fff"], [pointed.name, c.measureText(verb).width, "#00ffff"]]) {
      c.fillStyle = "#000";
      c.fillText(text, at + dx + ratio, y - 7 * ratio);
      c.fillStyle = color;
      c.fillText(text, at + dx, y - 8 * ratio);
    }
  }

  const mini = $("minimap").getContext("2d");
  const { tile: small, left: miniLeft, top: miniTop } = area.mini;
  mini.imageSmoothingEnabled = false;
  mini.fillStyle = "#0b0a08";
  mini.fillRect(0, 0, MINI * 64, MINI * 48);
  mini.drawImage(game.minimap, area.left * MINI, area.top * MINI, area.width * MINI, area.height * MINI, (area.left - miniLeft) * small, (area.top - miniTop) * small, area.width * small, area.height * small);
  mini.save();
  mini.translate(-miniLeft * small, -miniTop * small);
  drawMarks(mini, small, 1, { marked, broken, me, now, still });
  if (flashing(real)) markPeople(mini, small, 1);
  mini.restore();
  if (!$("world").hidden) {
    const tile = sizeWorld() * ratio;
    const world = $("world-map");
    game.world ??= drawWorldPicture(world.width, world.height, tile);
    const w = world.getContext("2d");
    w.drawImage(game.world.picture, 0, 0);
    // In a meeting, it is only for saying where you were when it was called.
    const plain = game.state.phase === "meeting";
    w.save();
    const shows = worldArea();
    w.translate(-shows.left * tile, -shows.top * tile);
    drawMarks(w, tile, Math.max(1, Math.min(tile, 30 * ratio) / 14), { marked: plain ? [] : marked, broken, pools: plain ? [] : game.pools, me: worldSpot(me), now, still, big: 2 });
    if (flashing(real)) markPeople(w, tile, 2);
    w.restore();
    w.drawImage(game.world.names, 0, 0);
  }

  const room = game.map.rooms.find(
    (r) => me.x >= r.left && me.x <= r.right && me.y >= r.top && me.y <= r.bottom,
  );
  const place = room ? room.name : "";
  if ($("place").textContent !== place) $("place").textContent = place;
}

// A brother, who is hard to see if he has come for someone else
function drawFoe(c, foe, them, x, y, { sx, sy, unit, now, still }) {
  const mine = foe.id === game.id;
  const [dx, dy] = them ? [them.x - x, them.y - y] : [0, 1];
  const far = Math.hypot(dx, dy) || 1;
  const lunge = still ? 0 : Math.sin(Math.PI * Math.min(1, Math.max(0, now - foe.struckAt) / 380)) * (["Ahrim", "Karil"].includes(foe.key) ? -2 : 4);
  const rise = still ? 1 : Math.min(1, (now - foe.came) / 700); // Up out of the ground
  const moving = foe.route.length > 1 && now - foe.start < game.tickMs && Math.hypot(foe.route[0][0] - foe.x, foe.route[0][1] - foe.y) > 0.2;
  const sprite = brotherSprite(foe.key, facing(dx, dy, "down"), moving && !still ? (now / 700) % 1 : null);
  const [left, top] = [sx(x * TILE + (lunge * dx) / far), sy(y * TILE + (lunge * dy) / far - 10)];
  c.globalAlpha = mine ? 0.3 : 0.12;
  c.fillStyle = "#000";
  c.fillRect(left + 5 * unit, top + 43 * unit, 22 * unit, 5 * unit);
  c.globalAlpha = (mine ? 0.92 : 0.3) * rise;
  drawPerson(c, sprite, left, top + Math.round((1 - rise) * 26 * unit), unit);
  c.globalAlpha = 1;
  if (mine) drawHealthBar(c, foe.health, left + 16 * unit, top - 9 * unit, unit);
}

// Your next steps, what is broken and where you are, on either map. tile is
// how big one is, and unit how big to draw the marks.
function drawMarks(c, tile, unit, { marked, broken, pools = game.pools, me, now, still, big = 1 }) {
  const box = (x, y, w, h) => c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  // A jumping blue exclamation point over each of your next steps. In the lobby
  // everything is open, which is too many for that, so those are dots.
  if (game.state.phase === "lobby") {
    c.fillStyle = "#2fb4ff";
    for (const { x, y } of marked) box((x + 0.5) * tile - 2 * unit, (y + 0.5) * tile - 2 * unit, 4 * unit, 4 * unit);
  } else {
    const spots = [];
    for (const s of marked) {
      // One is enough for several of the same thing side by side.
      if (!spots.some((o) => o.kind === s.kind && Math.abs(o.x - s.x) <= 4 && Math.abs(o.y - s.y) <= 4)) spots.push(s);
    }
    for (const { x, y } of spots) {
      const jump = still ? 0 : Math.round(Math.abs(Math.sin(now / 220 + x)) * 7);
      const top = Math.max(game.area.top * tile + 2 * unit, (y + 1) * tile - (22 + jump) * unit);
      const at = (x + 0.5) * tile - 3 * unit;
      const part = (dx, dy, w, h) => box(at + dx * unit, top + dy * unit, w * unit, h * unit);
      for (const [color, grow] of [["#000", 2], ["#2fb4ff", 0]]) {
        c.fillStyle = color;
        part(-grow, -grow, 6 + 2 * grow, 13 + 2 * grow);
        part(-grow, 16 - grow, 6 + 2 * grow, 6 + 2 * grow);
      }
      c.fillStyle = "#c4ecff"; // Shine
      part(0, 0, 2, 11);
    }
  }
  // The energy pools, bright when you can use them
  for (const { x, y } of pools) {
    for (const [color, size] of [["#3d2c06", 7], [game.you.poolReady ? "#ffe14d" : "#8a7434", 5]]) {
      c.fillStyle = color;
      box((x + 0.5) * tile - (size / 2) * unit, (y + 0.5) * tile - (size / 2) * unit, size * unit, size * unit);
    }
  }
  // The locked doors you have found
  c.fillStyle = "#ff4a3a";
  for (const [x, y] of game.state.race?.you?.doors ?? []) box(x * tile, y * tile, tile, tile);
  c.fillStyle = "#5fe0ff";
  for (const [x, y] of game.state.race?.you?.puzzles ?? []) box(x * tile, y * tile, tile, tile);
  // The boss: a horned head with red eyes
  const { boss } = game.state;
  if (boss && game.state.phase === "play") {
    const [x, y] = [(boss.x + 0.5) * tile, (boss.y + 0.5) * tile];
    for (const [color, grow] of [[Math.floor(now / 400) % 2 && !still ? "#ffd23f" : "#ff4a3a", 2], [{ jad: "#701424", zulrah: "#3f6a1a", hunllef: "#1f8c84" }[boss.kind] ?? "#14160f", 0]]) {
      c.fillStyle = color;
      for (const [dx, dy, w, h] of [[-6, -4, 12, 10], [-6, -10, 3, 7], [3, -10, 3, 7]]) box(x + (dx - grow) * unit, y + (dy - grow) * unit, (w + 2 * grow) * unit, (h + 2 * grow) * unit);
    }
    c.fillStyle = "#ff4a3a";
    for (const dx of [-4, 2]) box(x + dx * unit, y - unit, 2 * unit, 2 * unit);
  }
  if (Math.floor(now / 400) % 2) {
    c.fillStyle = "#ff4a3a";
    for (const { x, y } of broken) box((x + 0.5) * tile - 4 * unit, (y + 0.5) * tile - 4 * unit, 8 * unit, 8 * unit);
  }
  if (game.state.arena) {
    for (const { id, x, y, ghost } of game.state.players) {
      if (ghost || id === game.id) continue;
      for (const [color, size] of [["#000", 6], [TEAM_COLORS[teamOf(id)], 4]]) {
        c.fillStyle = color;
        box((x + 0.5) * tile - (size / 2) * unit, (y + 0.5) * tile - (size / 2) * unit, size * unit, size * unit);
      }
    }
  }
  if (!me) return;
  for (const [color, size] of [["#000", 6 * big + 2], ["#ff3030", 6 * big]]) {
    c.fillStyle = color;
    box((me.x + 0.5) * tile - (size / 2) * unit, (me.y + 0.5) * tile - (size / 2) * unit, size * unit, size * unit);
  }
}

// ---------- Controls ----------

// Where on the map a click was, in tiles
function tileAt(event) {
  const ratio = devicePixelRatio || 1;
  const x = event.clientX * ratio;
  const y = event.clientY * ratio;
  return { x: (x / camera.scale + camera.x) / TILE, y: (y / camera.scale + camera.y) / TILE, screen: { x, y } };
}

// Something you can use at a spot on the map, or undefined. Tall things can be
// clicked anywhere they are drawn, half a tile above the one they stand on.
function thingAt({ x, y }) {
  const { state, you, map } = game;
  const playing = state.phase === "play";
  if (!playing && state.phase !== "lobby") return undefined;
  const column = Math.floor(x);
  const below = y % 1 >= 0.5 ? [Math.floor(y), Math.floor(y) + 1] : [Math.floor(y)];
  const needed = activitiesLeft();
  const { boss } = state;
  if (boss && !boss.ending && !boss.under && you.alive && Math.abs(column - boss.x) <= 1 && Math.abs(Math.floor(y) - boss.y) <= 1) {
    return { action: "boss", verb: "Attack", name: BOSS_NAMES[boss.kind], x: boss.x, y: boss.y, wide: 1 };
  }
  const foe = state.race?.foes.find((f) => f.id === game.id);
  if (foe && column === foe.x && [foe.y, foe.y - 1].includes(Math.floor(y))) return { action: "boss", verb: "Attack", name: BROTHERS[foe.key].name, x: foe.x, y: foe.y };
  for (const row of below.reverse()) {
    const thing = (action, verb, name) => ({ action, verb, name, x: column, y: row });
    const body = state.bodies.find((b) => !b.boss && b.x === column && b.y === row);
    if (body && playing && you.alive && !roofOver(column, row)) return thing("report", "Report", body.name + "'s body");
    const broken = state.sabotage?.left.some(([bx, by]) => bx === column && by === row);
    if (broken && you.alive) {
      return state.sabotage.kind === "dragon" ? thing("repair", "Fire", "Ballista") : thing("repair", "Relight", "Brazier");
    }
    const kind = map.objects[row]?.[column];
    if (map.barrows) {
      if (state.race?.you?.puzzles?.some(([px, py]) => px === column && py === row)) return thing("puzzle", "Open", "Door");
      const wide = (action, verb, name, first) => ({ ...thing(action, verb, name), x: kind === first ? column : column - 1, more: 1 });
      if (kind === "1" || kind === "2") return wide("search", "Search", "Sarcophagus", "1");
      if (kind === "3") return thing("climb", "Climb-up", "Staircase");
      if (kind === "4" || kind === "5") return wide("open", "Open", "Chest", "4");
      const passage = state.race?.hunt && row === Math.floor(y) && (!playing || (you.imposter && you.alive)) && Object.values(map.barrows.brothers).some((b) => b.passage[0] === column && b.passage[1] === row);
      if (passage) return thing("trapdoor", "Climb into", "Secret passage");
      if (playing && !state.race?.hunt && [ORB_LETTER, BELL_LETTER].includes(kind)) return undefined; // No use in a race
    }
    const station = ACTIVITY_OBJECTS[kind];
    if (station === "prayer" && needed.includes(station) && isDarkAltar(map, column, row)) return thing("task", "Pray-at", "Zamorak altar");
    if (station && needed.includes(station)) return thing("task", ...ACTIVITY_VERBS[station]);
    if (kind === TABLE_LETTER) return thing("table", "Study", "Map table");
    if (kind === ORB_LETTER) return thing("orb", "Look into", "Magic ball");
    if (kind === DUMMY_LETTER && !playing) return thing("dummy", "Attack", "Combat dummy");
    if (kind === BANK_LETTER && !playing) return thing("bank", "Use", "Bank booth");
    if (kind === POOL_LETTER && (!playing || you.alive)) return thing("pool", "Drink", "Energy pool");
    if (kind === BELL_LETTER && playing && you.alive) return thing("bell", "Ring", "Bell");
    if (kind && TRAPDOOR_LETTERS.includes(kind) && row === Math.floor(y) && (!playing || (you.imposter && you.alive))) {
      return thing("trapdoor", "Climb down", "Trapdoor");
    }
  }
  return undefined;
}

// The mound at a spot, to dig into it. Clicking one just walks there.
function moundAt({ x, y }) {
  if (!game.map.barrows || game.map.floor[Math.floor(y)]?.[Math.floor(x)] !== "j") return undefined;
  const far = ([a, b]) => Math.max(Math.abs(a - Math.floor(x)), Math.abs(b - Math.floor(y)));
  const [key] = Object.entries(game.map.barrows.brothers).sort((a, b) => far(a[1].mound) - far(b[1].mound))[0];
  return { action: "dig", verb: "Dig", name: key + "'s mound", x: Math.floor(x), y: Math.floor(y) };
}

function walkTo({ x, y, screen }) {
  const now = performance.now();
  game.mark = { ...screen, at: now, color: "#ffff00" };
  game.aim = { x: Math.floor(x), y: Math.floor(y), at: now };
  send({ type: "walk", x: Math.floor(x), y: Math.floor(y) });
}

function goAndDo({ action, x, y }, { screen }) {
  game.mark = { ...screen, at: performance.now(), color: "#ff3030" };
  game.aim = null;
  send({ type: "do", action, x, y });
}

function clickMap(event) {
  if (!game) return;
  const spot = tileAt(event);
  const foe = foeAt(spot);
  const thing = thingAt(spot);
  if (foe) attackPlayer(foe, spot);
  else if (thing) goAndDo(thing, spot);
  else walkTo(spot);
}

// A mouse acts as soon as it is pressed. The map slides along while you move,
// so by the time it is let go another tile could be under it.
view.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "mouse" && event.button === 0 && !event.ctrlKey) clickMap(event);
});
let pointer = "mouse";
addEventListener("pointerdown", (event) => (pointer = event.pointerType), true);
view.addEventListener("click", (event) => {
  if (pointer !== "mouse") clickMap(event);
});
view.addEventListener("pointermove", (event) => {
  mouse = event.pointerType === "mouse" ? { clientX: event.clientX, clientY: event.clientY } : null;
});
view.addEventListener("pointerleave", () => (mouse = null));

let scrolled = 0;
view.addEventListener(
  "wheel",
  (event) => {
    event.preventDefault();
    // Touchpads send many small scrolls, and mice a few big ones.
    scrolled += event.deltaMode ? event.deltaY * 33 : event.deltaY;
    if (Math.abs(scrolled) < 60) return;
    zoom -= Math.sign(scrolled);
    scrolled = 0;
    save("zoom", zoom);
  },
  { passive: false },
);

$("scene").addEventListener("click", skipVictory);
addEventListener("keydown", (event) => {
  if (["Escape", " ", "Enter"].includes(event.key) && event.target.tagName !== "INPUT") skipVictory();
});

// The right-click menu, which a long press also opens on most phones
$("game").addEventListener("contextmenu", (event) => {
  // The browser's own menu is only of use for typing, such as to paste.
  if (event.target.tagName === "INPUT" && event.target.type !== "range") return;
  event.preventDefault();
  // This menu opens under the mouse, so clicking again often lands on it.
  if (event.target !== view && !$("options").contains(event.target)) return;
  const spot = tileAt(event);
  const people = peopleAt(spot);
  const thing = thingAt(spot) ?? moundAt(spot);
  const title = document.createElement("div");
  title.textContent = "Choose Option";
  const option = (verb, name, act) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("role", "menuitem");
    const who = document.createElement("b");
    who.textContent = name;
    button.append(verb + (name ? " " : ""), who);
    button.addEventListener("click", () => {
      closeOptions();
      if (game) act();
    });
    return button;
  };
  const menu = $("options");
  menu.replaceChildren(
    title,
    ...people.filter(canFight).map((player) => option("Attack", player.name, () => attackPlayer(player))),
    ...(thing ? [option(thing.verb, thing.name, () => goAndDo(thing, spot))] : []),
    ...(thing?.action === "dummy" && canSpec() ? [option("Spec", thing.name, () => goAndDo({ ...thing, action: "dummySpec" }, spot))] : []),
    ...(game.you.killWait ? [] : people.filter((p) => game.you.targets.some(({ id }) => id === p.id))).map(({ id, name }) => option("Attack", name, () => send({ type: "kill", id }))),
    ...(!game.you.barrage || game.you.barrage.used || game.you.barrage.seconds ? [] : people.filter((p) => game.you.barrage.targets.some(({ id }) => id === p.id))).map(({ id, name }) => option("Ice barrage", name, () => send({ type: "freeze", id }))),
    ...(game.state.phase === "lobby" && myGear()?.weapon in SPEC_HITS ? people : []).map(({ id, name }) => option(JUST_ATTACKS.includes(myGear().weapon) ? "Attack" : "Spec", name, () => send({ type: "spec", id }))),
    ...people.map(({ id, name }) => option("Follow", name, () => send({ type: "follow", id }))),
    option("Walk here", "", () => walkTo(spot)),
    option("Cancel", "", () => {}),
  );
  menu.hidden = false;
  // Keep it on the screen
  menu.style.left = Math.max(0, Math.min(event.clientX - menu.offsetWidth / 2, innerWidth - menu.offsetWidth)) + "px";
  menu.style.top = Math.max(0, Math.min(event.clientY, innerHeight - menu.offsetHeight)) + "px";
});

function closeOptions() {
  $("options").hidden = true;
}
addEventListener("pointerdown", (event) => {
  if (!$("options").contains(event.target)) closeOptions();
});
addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  closeOptions();
  closePlan();
  showWorld(false);
});
addEventListener("resize", closeOptions);
$("minimap").addEventListener("click", (event) => walkOnMap(event, $("minimap")));
// Walks to where someone clicked on either map
function walkOnMap(event, map) {
  if (!game) return;
  const box = map.getBoundingClientRect();
  const { area } = game;
  const from = map === $("minimap") ? { ...area.mini, down: (area.mini.across * 3) / 4 } : { left: area.left, top: area.top, across: area.width, down: area.height };
  send({
    type: "walk",
    x: Math.floor(from.left + ((event.clientX - box.left) / box.width) * from.across),
    y: Math.floor(from.top + ((event.clientY - box.top) / box.height) * from.down),
  });
}
$("run").addEventListener("click", () => send({ type: "run", on: !game.you.running }));
function showSound() {
  $("sound").textContent = sound.on ? "Sound: on (M)" : "Sound: off (M)";
  $("volume").value = sound.on ? sound.level : 0;
}
function toggleSound() {
  sound.toggle();
  showSound();
}
showSound();
$("sound").addEventListener("click", toggleSound);
$("volume").addEventListener("input", () => {
  sound.setLevel(Number($("volume").value));
  showSound();
});
// Let go of it to hear how loud that is.
$("volume").addEventListener("change", () => sound.play("bell"));
// Keys go back to the game once the mouse is done with it.
$("volume").addEventListener("pointerup", () => setTimeout(() => $("volume").blur()));
addEventListener("keydown", (event) => {
  const act = { m: toggleSound, w: () => showWorld(), x: nextVictim, z: freezeForFun }[event.key.toLowerCase()];
  if (!act || event.ctrlKey || event.metaKey || event.altKey) return;
  if (game && !document.querySelector("dialog[open]") && !["INPUT", "SELECT"].includes(event.target.tagName)) act();
});
$("start").addEventListener("click", () => send({ type: "start" }));
$("practice-list").append(
  ...[["kbd", "KBD"], ["jad", "Jad"], ["zulrah", "Zulrah"], ["hunllef", "Hunllef"], ["", "Send it away"]].map(([boss, label]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    if (boss) button.dataset.boss = boss;
    button.addEventListener("click", () => send({ type: "practise", boss: boss || null }));
    return button;
  }),
);
$("add-bot").addEventListener("click", () => send({ type: "bot", add: true }));
$("remove-bot").addEventListener("click", () => send({ type: "bot", add: false }));
$("again").addEventListener("click", () => send({ type: "again" }));
$("skip").addEventListener("click", () => choose(null));
$("confirm").addEventListener("click", () => {
  if (game.choice !== undefined) send({ type: "vote", id: game.choice });
});
$("stop").addEventListener("click", () => send({ type: "stop" }));
for (const [id, key, type = id] of [
  ["kill", "q"],
  ["freeze", "z"],
  ["attack", "a"],
  ["use", "e", "task"],
  ["race-act", "e"],
  ["report", "r"],
  ["bell", "b"],
  ["trapdoor", "v"],
  ["repair", "f"],
  ["dig", "h"],
  ["lights", "1", "sabotage"],
  ["dragon", "2", "sabotage"],
  ["teleblock", () => (game.state.race?.hunt ? "2" : "3")],
  ["events", () => (game.state.race?.hunt ? "3" : "4"), "sabotage"],
  ["table", "t"],
  ["orb", "t"],
  ["bank", "t"],
  ["dummy-spec", "t"],
  ["pool", "c"],
]) {
  const message = type === "sabotage" ? { type, kind: id } : { type, on: true };
  const act = id === "teleblock" ? chooseTeleblock : id === "kill" ? killPicked : id === "freeze" ? freezePicked : id === "race-act" ? raceAct : id === "events" ? () => send({ ...message, kind: game.state.race?.hunt ? "restless" : "events" }) : id === "dummy-spec" ? () => game.you.sparring && send({ type: "do", action: "dummySpec", x: game.you.sparring[0], y: game.you.sparring[1] }) : () => send(message);
  $(id).addEventListener("click", act);
  addEventListener("keydown", (event) => {
    if (!game || document.querySelector("dialog[open]") || event.key.toLowerCase() !== (typeof key === "function" ? key() : key) || event.ctrlKey || event.metaKey || event.altKey) return;
    if (["INPUT", "SELECT"].includes(event.target.tagName) || $(id).hidden || $(id).disabled || $(id).parentElement.hidden) return;
    act();
  });
}
show($("eat").firstElementChild, sharkPicture());
for (const [id, key, act] of [
  ["eat", SHARK_KEY, () => send({ type: "eat" })],
  ["special", " ", () => send({ type: "special", on: $("special").getAttribute("aria-pressed") !== "true" })],
  ...[0, 1, 2, 3].map((i) => [null, String(i + 1), () => useSlot(i)]),
]) {
  if (id) $(id).addEventListener("click", act);
  addEventListener("keydown", (event) => {
    if (!game || event.repeat || $("fight").hidden || (id && $(id).disabled) || document.querySelector("dialog[open]") || event.key.toLowerCase() !== key || event.ctrlKey || event.metaKey || event.altKey) return;
    if (!["INPUT", "SELECT"].includes(event.target.tagName)) act();
  });
}
// In a fight the space bar is only for that. It would otherwise also press the button last clicked, such as the shark.
for (const kind of ["keydown", "keyup"]) {
  addEventListener(kind, (event) => {
    if (event.key === " " && game?.state.arena?.you && !document.querySelector("dialog[open]") && !["INPUT", "SELECT"].includes(event.target.tagName)) event.preventDefault();
  });
}
$("fight-pick").addEventListener("click", () => openLoadout(0));
$("loadout-close").addEventListener("click", () => $("loadout").close());
function raceAct() {
  const { action, x, y } = game.state.race.near[0];
  send({ type: "do", action, x, y });
}
// The prayers against Jad. Which is on only changes with the next tick, so show it at once.
for (const [kind, key] of [["magic", "s"], ["ranged", "d"], ["melee", "f"]]) {
  const button = $("pray-" + kind);
  const act = () => {
    const on = button.getAttribute("aria-pressed") !== "true";
    for (const other of PRAYERS) $("pray-" + other).setAttribute("aria-pressed", String(on && other === kind));
    send({ type: "pray", prayer: kind });
  };
  button.addEventListener("click", act);
  addEventListener("keydown", (event) => {
    if (!game || event.repeat || document.querySelector("dialog[open]") || event.key.toLowerCase() !== key || event.ctrlKey || event.metaKey || event.altKey) return;
    if (["INPUT", "SELECT"].includes(event.target.tagName) || $("prayers").hidden || button.hidden) return;
    act();
  });
}
$("chat-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if ($("chat-text").value.trim()) send({ type: "chat", text: $("chat-text").value });
  $("chat-text").value = "";
});

// ---------- Emotes ----------

$("emotes").append(
  ...[...Object.entries(EMOTES), ["cape", "Skill cape"], ["energy", "White Monster"]].map(([kind, label]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.emote = kind;
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [40, 56];
    button.append(canvas, label, document.createElement("small"));
    button.addEventListener("click", () => send({ type: "emote", kind }));
    return button;
  }),
);
function showEmotes(open = $("emotes").hidden) {
  if (["meeting", "result"].includes(game?.state.phase)) open = false;
  $("emotes").hidden = !open;
  $("emote-button").setAttribute("aria-expanded", String(open));
  if (!open || !game) return;
  const { outfit } = game.state.roster.find((r) => r.id === game.id);
  Object.assign(showEmotes, { outfit, log: saved("collectionLog") });
  for (const button of $("emotes").children) {
    const { emote } = button.dataset;
    const c = button.firstChild.getContext("2d");
    c.clearRect(0, 0, 40, 56);
    if (emote === "cape") {
      const cape = capeOf(outfit);
      button.disabled = !cape;
      button.title = cape ? "" : "Put on a skill cape at the bank first";
      c.drawImage(capePicture(cape ?? CAPES.Attack), 4, 12);
    } else if (emote === "energy") {
      const { stat, needed, how } = lockedEmotes[emote] ?? { how: "" };
      button.disabled = !((myProgress()[SKILLS.length + stats.indexOf(stat)] || 0) >= needed);
      button.title = button.disabled ? "To unlock: " + how : "";
      button.lastChild.textContent = button.disabled ? how : "";
      drawPerson(c, emoting(outfit, emote, 2.5).sprite, VIEW_LEFT, VIEW_TOP);
      drawEnergy(c, 2.5, VIEW_LEFT, VIEW_TOP, 1, false);
    } else drawPerson(c, emoting(outfit, emote, 0.15).sprite, VIEW_LEFT, VIEW_TOP);
  }
}
$("emote-button").addEventListener("click", () => showEmotes());
addEventListener("keydown", (event) => {
  if (!game || document.querySelector("dialog[open]") || ["INPUT", "SELECT"].includes(event.target.tagName)) return;
  if (event.key === "Escape") showEmotes(false);
  if (event.key.toLowerCase() === "g" && !event.ctrlKey && !event.metaKey && !event.altKey) showEmotes();
});

$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(location.origin + "/?lobby=" + game.code);
    $("copy").textContent = "Copied!";
  } catch {
    $("copy").textContent = "Couldn't copy";
  }
});
$("leave").addEventListener("click", () => {
  const ws = socket;
  send({ type: "leave" }); // Or your character would wait for you
  socket = null;
  lostAt = null;
  keepSeat(null);
  ws?.close();
  $("code").value = game.code;
  history.replaceState(null, "", "/");
  showMenu("");
});

// ---------- Arriving ----------

if (mySeat() && (!invited || mySeat().code === invited)) connect({ type: "rejoin", ...mySeat() });
else if (invited) {
  $("menu-message").textContent = "You're invited to lobby " + invited + ". Pick a name, then press Join.";
  $("name").focus();
}
