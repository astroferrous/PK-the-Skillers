"""Game rules: the map, pathfinding, lobbies and the tick. No networking here."""

import json
import logging
import random
import re
import secrets
from collections import Counter, deque
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path

import arena
import barrows
import boss
import clues
import progress
from barrows import Hunt, Race
from boss import Boss, Hunllef, Jad, Zulrah
from bots import NAMES, Bot, Crew
from events import EVENTS
from tasks import ACTIVITIES, PARTS_EACH, TASK_OF, TASKS, deal_lists
from weather import COMING, KINDS, Weather

TICK_SECONDS = 0.6
MAX_PLAYERS = 10
MAX_NAME = 12
CODE_LENGTH = 4
CODE_LETTERS = "BCDFGHJKLMNPQRSTVWXZ"  # No vowels, so codes never spell words.
MAX_ENERGY = 100
RUN_COST = 1  # Energy per tick spent running
REST_GAIN = 0.5  # Energy per tick spent walking or standing

MIN_PLAYERS = 4
OUTFITS = 15  # As many as in static/characters.js. More than MAX_PLAYERS, so there is always a choice.
# A custom outfit is a list with one choice for each part of LOOK in
# static/characters.js. These are how many choices each part has.
LOOK_SIZES = [8, 9, 6, 7, 5, 4, 6, 3, 12, 10, 12, 12, 8, 8, 10]
LOOK_COLORS = range(8, 15)  # Which of those are colours
OWN_COLOR = re.compile("#[0-9a-f]{6}")
EMOTES = {"wave", "bow", "cheer", "clap", "laugh", "cry", "think", "angry", "dance", "jig", "spin", "headbang"}
REPORT_REACH = 2
BELL_REACH = 2
MAX_CHAT = 80


def ticks(seconds):
    return round(seconds / TICK_SECONDS)


FIRST_WAIT = ticks(15)  # Before the first kills of a game
RESULT_LENGTH = ticks(6)  # When nobody is thrown out
VOTES_SHOWN = ticks(3)  # Before the ejection scene
SCENE_LENGTH = ticks(7.2)


def imposters_for(players):
    return 1 if players < 7 else 2


# What the host can change in the lobby. Times are in seconds, and are
# rounded to whole ticks.
SETTINGS = {
    "map": {"label": "Map", "default": 0, "choices": [0, 1, 3, 2, 4]},  # Numbers in MAPS
    "barrows": {"label": "Barrows game", "default": 0, "choices": [0, 1]},  # A race, or with PKers
    "roofs": {"label": "Roofs", "default": 1, "choices": [1, 0]},  # They hide who is in a building you are not in
    "imposters": {"label": "PKers", "default": 0, "min": 0, "max": 3},  # 0 goes by the player count
    "vision": {"label": "Skiller vision", "default": 7, "min": 3, "max": 11},
    "imposterVision": {"label": "PKer vision", "default": 7, "min": 3, "max": 11},
    "weather": {"label": "Weather and night", "default": 0, "choices": [0, 1, 2, 3]},  # Off, or one of KINDS in weather.py for the whole game
    "clueSteps": {"label": "Clue scroll", "default": clues.STEPS, "min": 1, "max": clues.MOST_STEPS},
    "energy": {"label": "Skiller energy", "default": 0, "choices": [0, 1]},  # 1 never runs out
    "imposterEnergy": {"label": "PKer energy", "default": 0, "choices": [0, 1]},
    "killReach": {"label": "Kill distance", "default": 1, "min": 1, "max": 3},
    "killWait": {"label": "Kill cooldown", "default": 24, "min": 6, "max": 60},
    "bounty": {"label": "Bounty bonus", "default": 50, "min": 0, "max": 90},  # How many percent sooner they can kill again. 0 is no bounties
    "freezeTime": {"label": "Freeze time", "default": 9, "min": 0, "max": 30},  # 0 is no barrage at all
    "freezeWait": {"label": "Freeze cooldown", "default": 15, "min": 0, "max": 60},
    "freezeReach": {"label": "Freeze distance", "default": 5, "min": 1, "max": 10},
    "boss": {"label": "Group event after", "default": 90, "min": 0, "max": 300},  # 0 is never
    "firstBoss": {"label": "First Boss", "default": 0, "choices": list(range(len(boss.NAMES)))},  # The rest follow in the order of boss.NAMES
    "bellWait": {"label": "Meeting cooldown", "default": 15, "min": 0, "max": 120},
    "discussion": {"label": "Discussion time", "default": 30, "min": 0, "max": 120},
    "voting": {"label": "Voting time", "default": 45, "min": 15, "max": 180},
    "health": {"label": "Player HP", "default": arena.HEALTH, "min": 10, "max": 1000},  # These three are only for the arena.
    "sharks": {"label": "Sharks", "default": arena.SHARKS, "min": 0, "max": 28},
    "heal": {"label": "Shark heals", "default": arena.HEAL, "min": 1, "max": 200},
}


def allowed(setting):
    """What a setting can be: one of its choices, or any whole number in its range."""
    return setting.get("choices") or range(setting["min"], setting["max"] + 1)


TRAPDOORS = "xyzuvw"  # Each letter is on the map twice, and joins those two places
TRAPDOOR_WAIT = ticks(6)

# What PKers can do to everyone else. Each is put right at every one of its
# map objects.
SABOTAGES = {
    "lights": {"object": "Z", "time": None},  # Skillers see less until the braziers are relit
    "dragon": {"object": "Q", "time": ticks(45)},  # Elvarg. PKers win unless two people fire the ballistae
}
SABOTAGE_WAIT = ticks(30)
CAVE_IN_LENGTH = ticks(12)  # How long nobody can dig into a mound, or climb out
TELEBLOCK_LENGTH = ticks(9)  # How long a building's doors stay shut
MOST_DOORS = 8  # Places with more ways in than this cannot be teleblocked

# How long a player's character waits for them after they lose connection
AWAY_IN_GAME = ticks(60)
AWAY_IN_LOBBY = ticks(15)
EMOTE_LENGTH = ticks(6)
CAST_LENGTH = 3  # Ticks that casting ice barrage shows
SPEC_LENGTH = 2  # Ticks that a special attack takes to act out
TRACKS_LAST = 5  # Ticks that footprints are sent for. The page shows them for 2 seconds, from once whoever left them has walked on.
SPLASH_CHANCE = 0.2  # How often ice barrage misses
BOTS_ALONE = ticks(12)  # Discussion time once only bots are left
LAST_WORDS = 4  # Ticks a visitor stays once you have dealt with them
ENERGISED = ticks(24)  # How long you run without tiring, if you did well
POOL_WAIT = ticks(40)  # How often a PKer can use an energy pool
MAX_INBOX = 100
DARK_VISION = 2
RACE_ACTIONS = ("dig", "climb", "search", "open", "puzzle")

# Old School order: straight lines are tried before diagonals.
DIRECTIONS = [(-1, 0), (1, 0), (0, 1), (0, -1), (-1, 1), (1, 1), (-1, -1), (1, -1)]


class GameError(Exception):
    """A request the player should be told about."""


class GameMap:
    def __init__(self, data):
        self.data = data
        self.floor = data["floor"]
        self.objects = data["objects"]
        self.height = len(self.floor)
        self.width = len(self.floor[0])
        self.spawns = [tuple(spot) for spot in data["spawns"]]
        self.barrows = data.get("barrows")  # Where everything is for the race in barrows.py, if this is its map
        self.arena = [[tuple(spot) for spot in side] for side in data.get("arena", [])]  # Where each team starts, if this is the PvP arena
        self.lairs = [tuple(spot) for spot in data.get("lairs", [])]  # Where the King Black Dragon can land
        self.bell = next(
            ((x, y) for y, row in enumerate(self.objects) for x, kind in enumerate(row) if kind == "G"),
            None,
        )
        self.stations = {
            kind: [
                (x, y)
                for y, row in enumerate(self.objects)
                for x, square in enumerate(row)
                if square == task["object"]
            ]
            for kind, task in ACTIVITIES.items()
        }
        found = {}
        for y, row in enumerate(self.objects):
            for x, square in enumerate(row):
                if square in TRAPDOORS:
                    found.setdefault(square, []).append((x, y))
        self.trapdoors = {}  # Where each one comes out
        for a, b in found.values():
            self.trapdoors |= {a: b, b: a}
        self.repairs = {
            kind: [(x, y) for y, row in enumerate(self.objects) for x, square in enumerate(row) if square == s["object"]]
            for kind, s in SABOTAGES.items()
        }
        self.tables = self._all("a")
        self.pools = self._all("e")
        self.orbs = self._all("g")
        self.banks = self._all("B")
        self.dummies = self._all("h")  # To try weapons out on in the lobby
        # Rooms with walls all round, which are the ones with a roof. Each is
        # everything from wall to wall.
        self.buildings = []
        self.doors = {}  # The ways into each place that can be teleblocked
        for room in data.get("rooms", []):
            left, top, right, bottom = room["left"] - 1, room["top"] - 1, room["right"] + 1, room["bottom"] + 1
            edge = [
                (x, y)
                for y in range(top, bottom + 1)
                for x in range(left, right + 1)
                if x in (left, right) or y in (top, bottom)
            ]
            doors = [spot for spot in edge if self.is_open(*spot)]
            kinds = Counter(self.objects[y][x] for x, y in edge if (x, y) not in doors)
            if len(doors) <= MOST_DOORS and set(kinds) <= {"#", "="}:
                self.doors[room["name"]] = doors
                if set(kinds) == {"#"}:
                    self.buildings.append({"name": room["name"], "left": left, "top": top, "right": right, "bottom": bottom})
        self.inside = {
            (x, y): frozenset(
                (bx, by) for by in range(b["top"], b["bottom"] + 1) for bx in range(b["left"], b["right"] + 1)
            )
            for b in self.buildings
            for y in range(b["top"], b["bottom"] + 1)
            for x in range(b["left"], b["right"] + 1)
            if self.is_open(x, y)
        }
        # What lightning lights up: everywhere without a roof, and above ground
        self.outdoors = frozenset(
            (x, y) for y in range(self.height) for x in range(self.width) if not (self.barrows and self.floor[y][x] in "tu") and not any(b["left"] <= x <= b["right"] and b["top"] <= y <= b["bottom"] for b in self.buildings)
        )
        self.everything = frozenset((x, y) for y in range(self.height) for x in range(self.width))
        self.sight_from = lru_cache(maxsize=8192)(self._sight_from)  # Walls never move.

    @classmethod
    def load(cls, path=Path(__file__).with_name("map.json")):
        return cls(json.loads(Path(path).read_text(encoding="utf-8")))

    def _all(self, kind):
        return [(x, y) for y, row in enumerate(self.objects) for x, square in enumerate(row) if square == kind]

    def is_open(self, x, y):
        """Any object but a trapdoor blocks its tile, and so does water."""
        return (
            0 <= x < self.width
            and 0 <= y < self.height
            and self.objects[y][x] in " " + TRAPDOORS
            and self.floor[y][x] not in "~*"  # Water and lava
        )

    def room_at(self, x, y):
        for room in self.data.get("rooms", []):
            if room["left"] <= x <= room["right"] and room["top"] <= y <= room["bottom"]:
                return room["name"]
        return None

    def place_near(self, x, y):
        """The name of the nearest room, inside it or not"""
        away = lambda r: max(r["left"] - x, x - r["right"], 0) + max(r["top"] - y, y - r["bottom"], 0)
        return min(self.data["rooms"], key=away)["name"]

    def can_step(self, x, y, dx, dy):
        """Diagonal steps may not cut a corner."""
        if not self.is_open(x + dx, y + dy):
            return False
        return not (dx and dy) or (self.is_open(x + dx, y) and self.is_open(x, y + dy))

    def _clear_line(self, start, end):
        """True if no wall stands between two tiles."""
        (x0, y0), (x1, y1) = start, end
        steps = max(abs(x1 - x0), abs(y1 - y0))
        for i in range(1, steps):
            x = (2 * (x0 * steps + (x1 - x0) * i) + steps) // (2 * steps)
            y = (2 * (y0 * steps + (y1 - y0) * i) + steps) // (2 * steps)
            if self.objects[y][x] == "#":
                return False
        return True

    def _sight_from(self, x, y, reach, whole_building=False):
        """Every tile that can be seen from one tile, up to reach tiles away.

        With whole_building, all of the building it is in can be seen too.
        """
        if whole_building:
            return self.sight_from(x, y, reach) | self.inside.get((x, y), frozenset())
        return frozenset(
            (tx, ty)
            for ty in range(max(0, y - reach), min(self.height, y + reach + 1))
            for tx in range(max(0, x - reach), min(self.width, x + reach + 1))
            if (tx - x) ** 2 + (ty - y) ** 2 <= (reach + 0.5) ** 2
            # Checked both ways, so if I can see you then you can see me.
            and (self._clear_line((x, y), (tx, ty)) or self._clear_line((tx, ty), (x, y)))
        )

    def clear_shot(self, start, end):
        """True if a straight line between the middles of two tiles touches no wall.

        Stricter than what can be seen, which lets you peek round a corner.
        """
        (x0, y0), (x1, y1) = start, end
        corners = set()
        for y in range(min(y0, y1), max(y0, y1) + 1):
            for x in range(min(x0, x1), max(x0, x1) + 1):
                if self.objects[y][x] != "#":
                    continue
                enter, leave = 0.0, 1.0  # How far along the line is inside this wall
                for from_, to, wall in ((x0, x1, x), (y0, y1, y)):
                    if from_ != to:
                        near, far = sorted(((wall - 0.5 - from_) / (to - from_), (wall + 0.5 - from_) / (to - from_)))
                        enter, leave = max(enter, near), min(leave, far)
                if leave - enter > 1e-9:
                    return False
                if abs(leave - enter) <= 1e-9:
                    corner = round(enter, 6)
                    if corner in corners:
                        return False  # Between two walls that meet at a corner
                    corners.add(corner)
        return True

    def within_steps(self, start, reach, shut=()):
        """Tiles that can be walked to in up to reach steps, nearest first.

        None of the shut tiles can be walked through.
        """
        steps = {start: 0}
        queue = deque([start])
        while queue:
            here = queue.popleft()
            if steps[here] == reach:
                continue
            for dx, dy in DIRECTIONS:
                there = (here[0] + dx, here[1] + dy)
                if there not in steps and there not in shut and self.can_step(*here, dx, dy):
                    steps[there] = steps[here] + 1
                    queue.append(there)
        return steps

    def find_path(self, start, goal, shut=()):
        """Tiles to walk from start, not including start itself.

        If the goal cannot be reached, leads to the closest tile that can.
        None of the shut tiles can be walked through.
        """
        came_from = {start: None}
        distance = {start: 0}
        queue = deque([start])
        while queue and goal not in came_from:
            here = queue.popleft()
            for dx, dy in DIRECTIONS:
                there = (here[0] + dx, here[1] + dy)
                if there not in came_from and there not in shut and self.can_step(*here, dx, dy):
                    came_from[there] = here
                    distance[there] = distance[here] + 1
                    queue.append(there)
        if goal not in came_from:
            gx, gy = goal
            goal = min(
                came_from,
                key=lambda t: ((t[0] - gx) ** 2 + (t[1] - gy) ** 2, distance[t]),
            )
        return self._walked(came_from, goal)

    @lru_cache(maxsize=None)
    def _anywhere(self):
        """Every tile that can be walked to from the bank"""
        return tuple(self.within_steps(self.spawns[0], self.width * self.height))

    def far_from(self, tile):
        return [(x, y) for x, y in self._anywhere() if abs(x - tile[0]) + abs(y - tile[1]) > 15]

    def path_beside(self, start, thing, shut=()):
        """Tiles to walk to the nearest place from which a thing can be used."""
        beside = lambda here: apart(here, thing) <= 1 and thing in self.sight_from(*here, 1)
        path = self.path_where(start, beside, shut)
        return self.find_path(start, thing, shut) if path is None else path

    def path_where(self, start, test, shut=()):
        """Tiles to walk to the nearest one that passes a test, or None if none does."""
        came_from = {start: None}
        queue = deque([start])
        while queue:
            here = queue.popleft()
            if test(here):
                return self._walked(came_from, here)
            for dx, dy in DIRECTIONS:
                there = (here[0] + dx, here[1] + dy)
                if there not in came_from and there not in shut and self.can_step(*here, dx, dy):
                    came_from[there] = here
                    queue.append(there)
        return None

    def glide(self, start, goal):
        """The tiles a ghost crosses, straight through anything. They stay above or under ground."""
        areas = (self.barrows or {}).get("areas") or [(0, 0, self.width, self.height)]
        left, top, width, height = next(a for a in areas if a[0] <= start[0] < a[0] + a[2] and a[1] <= start[1] < a[1] + a[3])
        goal = (max(left, min(left + width - 1, goal[0])), max(top, min(top + height - 1, goal[1])))
        (x, y), path = start, []
        while (x, y) != goal:
            x += (goal[0] > x) - (goal[0] < x)
            y += (goal[1] > y) - (goal[1] < y)
            path.append((x, y))
        return path

    @staticmethod
    def _walked(came_from, end):
        path = []
        while came_from[end] is not None:
            path.append(end)
            end = came_from[end]
        return path[::-1]


MAPS = [GameMap.load(), *(GameMap.load(Path(__file__).with_name(name)) for name in ("wilderness.json", "barrows.json", "prifddinas.json", "arena.json"))]
WILDERNESS = MAPS[1]


@dataclass
class Player:
    id: int
    name: str
    outfit: int | list  # See is_outfit
    seat: int  # Which spot in the bank they start from
    x: int
    y: int
    goal: tuple | None = None  # Clicked since the last tick
    errand: tuple | None = None  # What to do on arrival, and to which tile
    path: deque = field(default_factory=deque)
    following: int | None = None  # The id of the player they walk after
    specing: int | None = None  # And whom they will use their special attack on getting there, for fun in the lobby
    sparring: tuple | None = None  # The dummy they are hitting
    spar_special: bool = False  # Whether the next blow is a special attack
    spar_ready: int = 0  # The tick from which they can strike again
    steps: list = field(default_factory=list)  # Tiles crossed in the last tick
    running: bool = True
    energy: float = MAX_ENERGY
    imposter: bool = False
    title_color: str = "#ff981f"
    pack_color: str = "#86b0c4"  # Of Ava's assembler
    crystal_color: str = "#b9c7d9"  # Of crystal armour
    team: int = 1  # For the arena, picked by the host
    loadout: list = field(default_factory=lambda: list(arena.LOADOUT))  # The weapons they take there
    alive: bool = True
    known_dead: bool = False  # Everyone has been told, at a meeting
    watching: bool = False  # Came too late for this game, so only looks on
    away: int | None = None  # Ticks left to come back, after losing connection
    key: str = field(default_factory=lambda: secrets.token_urlsafe(16))  # Lets only them come back
    blocked: bool = False  # Held up at a teleblocked door
    emote: str | None = None  # What they are acting out, if anything
    emote_at: int = 0  # The tick they started it
    skills: list = field(default_factory=progress.none)  # Tasks ever finished, by skill, and what else they did
    gear: dict = field(default_factory=progress.bare)  # Their weapon, shield and cape
    facing: tuple = (0, 1)  # The way they last walked. Down is towards you.
    skilled: bool = False  # Those have changed since they were last sent
    visitor: object = None  # Their random event, from events.py
    visitor_tile: tuple = (0, 0)
    energised: int = 0  # Ticks left of running without tiring
    tired: bool = False  # Walking only because they ran out of energy
    pools_used: set = field(default_factory=set)  # Which energy pools, this game
    thirsty: bool = False  # Has finished a task since their last energy pool
    pool_wait: int = 0  # What PKers have instead, having no tasks to finish
    at_table: bool = False  # Looking at the map table
    at_orb: bool = False  # Looking into the magic ball
    at_bank: bool = False  # Choosing their gear
    kill_wait: int = 0
    bounty: int | None = None  # Whom a PKer is after, by id
    freeze_wait: int = 0  # Until they can cast ice barrage
    freeze_used: bool = False  # Once a round
    frozen: int = 0  # Ticks until they can move again
    fighting: bool = False  # Hitting the King Black Dragon whenever they can
    prayer: str | None = None  # Against every boss but the dragon, one of boss.STYLES
    jad_hits: int = 0  # Times he, or Zulrah, has hurt them
    swing_wait: int = 0  # Ticks until their next blow
    swung: int = -99  # The tick of their last one
    iced: int = 0  # Ticks left of looking frozen, for fun in the lobby
    trapdoor_wait: int = 0
    bell_used: bool = False
    tasks: list = field(default_factory=list)  # Their task list
    parts_done: Counter = field(default_factory=Counter)  # Parts finished, by task
    task: object = None  # The task window that is open
    clue: object = None  # Their clue scroll, from clues.py
    stats: Counter = field(default_factory=Counter)  # For the summary at the end
    inbox: list = field(default_factory=list)  # Chat to send with the next state
    bot: object = None  # Their mind, from bots.py, if nobody is playing them

    @property
    def tile(self):
        return (self.x, self.y)


@dataclass
class Cast:
    """An ice barrage, which everyone who can see where it lands gets to see."""

    id: int
    caster: int  # Never sent to anyone, though they can be seen casting it
    target: int
    x: int
    y: int
    splash: bool
    at: int  # The tick


@dataclass
class Spec:
    """A special attack, which is only for show, or any attack in the arena."""

    id: str
    by: int
    target: int | None  # None if it is on a dummy
    kind: str  # The weapon
    hits: list
    at: int  # The tick
    special: bool = True
    best: list | None = None  # Which are the most it can do. Worked out from the hits, unless something changed those.
    spot: tuple | None = None  # Where the dummy is


def claw_hits():
    """Four hits, as in the real thing: each half of the last, from the first to land."""
    first = next((i for i in range(4) if random.random() < 0.7), None)
    if first is None:
        return [0, 0, 1, 1]
    most = random.randint(16, 48)
    left = [[most, most // 2, most // 4, most // 4 + 1], [most, most // 2, most // 2 + 1], [most, most + 1], [most + 8]][first]
    return [0] * first + left


def best_hits(kind, hits):
    """Which hits of a special attack are as hard as they can be. As in the real thing, none under 10 count."""
    if kind == "claws":
        # The first to land decides the rest.
        first = next(i for i, hit in enumerate(hits) if hit)
        top = hits[first] == (56 if first == 3 else 48)
        return [top and hit >= 10 for hit in hits]
    if kind == "scythe":
        return [hit == most for hit, most in zip(hits, SCYTHE_HITS)]
    return [hit == MOST[kind][0] for hit in hits]


SCYTHE_HITS = (50, 25, 12)  # Each half as hard as the one before
# The hardest that each special attack can hit, as on a dummy. The staff's is ice barrage.
MOST = {
    "dds": [48, 48], "voidwaker": [105], "godsword": [85], "shadow": [75], "twistedbow": [90], "bowfa": [66], "blowpipe": [40], "trident": [45],
    "whip": [50], "scimitar": [47], "maul": [55, 55], "warhammer": [75], "zaryte": [55], "dinhs": [40], "claws": [48, 24, 12, 13], "scythe": [*SCYTHE_HITS], "staff": [30],
    "darkbow": [48, 48], "shortbow": [32, 32], "fang": [50],
}  # fmt: skip
# The weapons with a special attack for fun, and how hard each hits. How they
# look is in static/emotes.js.
SPECS = {
    "claws": claw_hits,
    "dds": lambda: [random.randint(1, 48) if random.random() < 0.8 else 0 for _ in range(2)],
    "voidwaker": lambda: [random.randint(35, 105)],  # Which never misses
    "godsword": lambda: [random.randint(10, 85) if random.random() < 0.85 else 0],
    "whip": lambda: [random.randint(1, 50) if random.random() < 0.85 else 0],
    "scimitar": lambda: [random.randint(1, 47) if random.random() < 0.85 else 0],
    "maul": lambda: [random.randint(10, 55) if random.random() < 0.85 else 0 for _ in range(2)],
    "warhammer": lambda: [random.randint(15, 75) if random.random() < 0.85 else 0],
    "zaryte": lambda: [random.randint(25, 55)],  # Which never misses either
    "dinhs": lambda: [random.randint(10, 40) if random.random() < 0.85 else 0],
    "fang": lambda: [random.randint(10, 50) if random.random() < 0.95 else 0],
    # Two arrows each: dragons' heads that always hurt, and a pair shot as fast as they can
    "darkbow": lambda: [random.randint(8, 48) for _ in range(2)],
    "shortbow": lambda: [random.randint(1, 32) if random.random() < 0.85 else 0 for _ in range(2)],
    # These only have their usual attack.
    "scythe": lambda: [random.randint(1, most) if random.random() < 0.85 else 0 for most in SCYTHE_HITS],
    "shadow": lambda: [random.randint(1, 75) if random.random() < 0.9 else 0],
    "twistedbow": lambda: [random.randint(1, 90) if random.random() < 0.85 else 0],
    "bowfa": lambda: [random.randint(1, 66) if random.random() < 0.95 else 0],
    "blowpipe": lambda: [random.randint(1, 40) if random.random() < 0.85 else 0],
    "trident": lambda: [random.randint(1, 45) if random.random() < 0.85 else 0],
}
SPEC_REACH = {"zaryte": 10, "shadow": 8, "twistedbow": 10, "bowfa": 10, "blowpipe": 7, "trident": 8, "darkbow": 10, "shortbow": 7}  # In tiles. The others are for up close.


LAST_LOOK = 7  # Ticks that a boss is still shown for once the game is over


@dataclass
class Body:
    id: int  # The player who died
    name: str
    x: int
    y: int
    killer: int | None = None  # Never sent to anyone
    boss: bool = False  # Killed by Jad, which everyone knows, so there is nothing to report
    at: int = 0  # The tick it happened


def apart(a, b):
    return max(abs(a[0] - b[0]), abs(a[1] - b[1]))


def is_outfit(outfit):
    """A ready-made outfit's number, or a custom one's list of choices.

    Colours are one of the choices or any other, such as "#1a2b3c". Bots have
    outfits of their own, which nobody else can wear.
    """
    if type(outfit) is list:
        return len(outfit) == len(LOOK_SIZES) and all(
            (type(choice) is int and 0 <= choice < size)
            or (part in LOOK_COLORS and type(choice) is str and OWN_COLOR.fullmatch(choice) is not None)
            for part, (choice, size) in enumerate(zip(outfit, LOOK_SIZES))
        )
    return type(outfit) is int and 0 <= outfit < OUTFITS


def clean_name(name):
    if not isinstance(name, str):
        raise GameError("Enter a name.")
    name = " ".join(name.split())
    if not name:
        raise GameError("Enter a name.")
    if len(name) > MAX_NAME:
        raise GameError(f"Names can be up to {MAX_NAME} characters.")
    if not all(c.isascii() and (c.isalnum() or c in " -_") for c in name):
        raise GameError("Names can use letters, numbers, spaces, - and _.")
    return name


class Lobby:
    """One group of players and their game.

    Phases: "lobby" (waiting), "play", "meeting", "result" (of a vote), "over".
    """

    def __init__(self, code, game_map):
        self.boss_kind = next(iter(boss.NAMES))  # The one for this game
        self.boss_games = 0  # How many have come since the host chose the first
        self.code = code
        self.map = game_map
        self.players = {}
        self.tick_count = 0
        self.empty_ticks = 0
        self._next_id = 1
        self.settings = {name: setting["default"] for name, setting in SETTINGS.items()}
        self.crew = Crew(self)
        self._to_lobby()

    def _new_crypts(self):
        """What goes on under the Barrows, by which of its two games it is"""
        return (Hunt if self.settings["barrows"] else Race)(self) if self.map.barrows else None

    def _new_arena(self):
        return arena.Arena(self) if self.map.arena else None

    @property
    def race(self):
        """That, if it is the race, which has no roles or meetings"""
        return self.crypts if self.crypts and not self.crypts.hunting else None

    @property
    def hunt(self):
        """And if it is the one with PKers"""
        return self.crypts if self.crypts and self.crypts.hunting else None

    def _to_lobby(self):
        self.phase = "lobby"
        self.arena = self._new_arena()
        self.crypts = self._new_crypts()
        self.timer = 0
        self.voting = False  # Meetings begin with a discussion
        self.play_ticks = 0  # How long this game has been going, without meetings
        self.bell_wait = 0
        self.sabotage = None  # The kind going on
        self.sabotage_left = None  # Ticks until it is too late, if it can be
        self.repaired = {}  # Who put it right, by place
        self.sabotage_wait = 0
        self.weather = Weather()
        self.tracks = []  # Footprints in the rain: x, y, which way they went, and the tick
        self.teleblock = None  # The place that is shut
        self.teleblock_left = 0
        self.earned = {}  # Player's name: what they have unlocked, for when the game ends
        self.boss = None  # From boss.py, while it is here
        self.last_boss = None  # The one that was here as the game ended
        self.ended_at = 0  # The tick it did
        self.boss_came = False
        self.boss_slain = False
        self.bodies = []
        self.casts = []  # The latest ice barrages
        self.specs = []  # And special attacks
        self.votes = {}  # Voter id: the id they voted for, or None to skip
        self.meeting = None
        self.found = None  # Who found which body, if that is what the meeting is about
        self.result = None
        self.scene = None  # Who everyone is watching being thrown out
        self.winner = None
        self.win_reason = None

    # ----- Coming and going -----

    @property
    def host(self):
        """Whoever has been here longest, out of the people who are here now."""
        people = [p for p in self.players.values() if not p.bot]
        here = [p.id for p in people if p.away is None and not p.watching]
        return min(here or [p.id for p in people], default=None)

    def join(self, name, outfit=None, skills=None, gear=None, title_color=None, pack_color=None, crystal_color=None):
        """Add a player, in the outfit they asked for if it is free.

        Anyone who comes during a game watches it as a ghost, and plays in the next.
        """
        name = clean_name(name)
        skills = skills or progress.none()
        bots = [p for p in self.players.values() if p.bot]
        if len(self.players) >= MAX_PLAYERS and not (bots and self.phase == "lobby"):
            raise GameError("That lobby is full.")
        namesake = next((p for p in self.players.values() if p.name.lower() == name.lower()), None)
        if namesake and not namesake.bot:
            raise GameError("Someone in that lobby already has that name.")
        if namesake:
            namesake.name = self._free_name(namesake.name)
        if len(self.players) >= MAX_PLAYERS:
            self.leave(bots[-1])  # They make room for people.
        outfits = [p.outfit for p in self.players.values()]
        if not is_outfit(outfit) or outfit in outfits:
            outfit = next(i for i in range(OUTFITS) if i not in outfits)
        seats = {p.seat for p in self.players.values()}
        seat = next(i for i in range(MAX_PLAYERS) if i not in seats)
        x, y = self.map.spawns[seat]
        late = self.phase != "lobby"
        player = Player(self._next_id, name, outfit, seat, x, y, alive=not late, known_dead=late, watching=late, skills=skills)
        player.gear = progress.allowed_gear(skills, gear)
        self.color_title(player, title_color)
        self.color_pack(player, pack_color)
        self.color_crystal(player, crystal_color)
        teams = [p.team for p in self.players.values()]
        player.team = min(arena.TEAMS, key=teams.count)
        self._next_id += 1
        self.players[player.id] = player
        self._announce(f"{name} is watching, and will play in the next game." if late else f"{name} has joined.")
        return player

    def add_bot(self, player, who=None):
        """Add a bot: the one with that place in NAMES, or any."""
        if self.phase != "lobby":
            return
        if player.id != self.host:
            raise GameError("Only the host can add bots.")
        if self.race:
            raise GameError("Bots can't play in the race.")
        if len(self.players) >= MAX_PLAYERS:
            raise GameError("The lobby is full.")
        here = [p.outfit for p in self.players.values() if p.bot]
        free = [i for i in range(len(NAMES)) if OUTFITS + i not in here]
        if who is None:
            who = random.choice(free)
        elif type(who) is not int or who not in free:
            return
        bot = self.join(self._free_name(NAMES[who]))
        bot.outfit = OUTFITS + who  # They always look like themselves.
        bot.bot = Bot(self.crew, bot)

    def _free_name(self, name):
        """The name, with a number after it if someone here has it."""
        taken = {p.name.lower() for p in self.players.values()}
        return next(n for n in [name, *(f"{name} {i}" for i in range(2, 99))] if n.lower() not in taken)

    def remove_bot(self, player, who=None):
        """Take out a bot: the one with that place in NAMES, or the newest."""
        if self.phase != "lobby":
            return
        if player.id != self.host:
            raise GameError("Only the host can remove bots.")
        bots = [p for p in self.players.values() if p.bot and (who is None or p.outfit == OUTFITS + who)]
        if bots:
            self.leave(bots[-1])

    def drop(self, player):
        """They lost connection. Their character stands still, in case they come back."""
        if player.id not in self.players or player.away is not None:
            return
        player.away = AWAY_IN_LOBBY if self.phase in ("lobby", "over") else AWAY_IN_GAME
        self._stand_still(player)
        self._close_vote_if_done()

    def come_back(self, key):
        """The player who was given this key, back in their place."""
        for player in self.players.values():
            if isinstance(key, str) and secrets.compare_digest(player.key.encode(), key.encode()):
                player.away = None
                return player
        raise GameError("You were away too long, so you are out of that game.")

    def _here(self):
        return [p for p in self.players.values() if p.away is None]

    def leave(self, player):
        if self.players.pop(player.id, None) is None:
            return
        if self.phase in ("lobby", "over") or player.watching or self.race or self.arena:
            self._announce(f"{player.name} has left.")
        else:
            # The task bar shrinks when an adventurer goes, which would give it away.
            role = "was a PKer" if player.imposter else "was not a PKer"
            self._announce(f"{player.name} has left. {player.name} {role}.")
        if all(p.bot for p in self.players.values()):
            self.players.clear()  # Bots do not stay without anyone to play with.
            self._to_lobby()
            return
        self.votes = {v: t for v, t in self.votes.items() if player.id not in (v, t)}
        for p in self.players.values():
            if p.bounty == player.id:
                self._new_bounty(p)
        self._check_winner()
        if self.phase == "meeting":
            self._close_vote_if_done()

    # ----- Starting and ending -----

    def wear(self, player, outfit):
        """Change outfit, before the game only and never to one in use."""
        if self.phase != "lobby" or not is_outfit(outfit):
            return
        if outfit == player.outfit:
            return
        if any(p.outfit == outfit for p in self.players.values()):
            raise GameError("Someone else is wearing that.")
        player.outfit = outfit

    def color_title(self, player, color):
        """The colour that the title after their name is in, such as "#1a2b3c", if it is one"""
        if type(color) is str and OWN_COLOR.fullmatch(color):
            player.title_color = color

    def color_pack(self, player, color):
        """The colour of their Ava's assembler, likewise"""
        if type(color) is str and OWN_COLOR.fullmatch(color):
            player.pack_color = color

    def color_crystal(self, player, color):
        """The colour of their crystal armour, likewise"""
        if type(color) is str and OWN_COLOR.fullmatch(color):
            player.crystal_color = color

    def open_bank(self, player, looking):
        """The bank keeps everyone's capes, weapons and shields, for before a game."""
        if not looking:
            player.at_bank = False
        elif self.at_booth(player):
            self._stand_still(player)
            player.at_bank = True

    def at_booth(self, player):
        return self.phase == "lobby" and self._beside(player, self.map.banks)

    def wield(self, player, slot, item):
        """Put something on from the bank, or take it off."""
        if not player.at_bank or self.phase != "lobby" or type(slot) is not str or slot not in player.gear:
            return
        if not progress.may_wield(player.skills, slot, item):
            raise GameError("You have not unlocked that yet.")
        player.gear = progress.wield(player.gear, slot, item)

    def _achieve(self, player, stat):
        """Count something towards what people unlock. Bots don't collect anything."""
        if player.bot:
            return
        player.skilled = True
        for name in progress.achieve(player.skills, stat):
            self._unlocked(player, name)
        for name in progress.emotes_won(player.skills, stat):
            player.inbox.append({"name": None, "text": f"You have unlocked the {name} emote! It is with the other emotes (G).", "ghost": False})
            self.earned.setdefault(player.name, []).append(f"{name} emote")

    def _unlocked(self, player, name):
        player.inbox.append({"name": None, "text": f"You have unlocked the {name}! Put {'them' if name.endswith(('boots', 'gloves', 'robes', 'hammers')) else 'it'} on at the bank.", "ghost": False})
        # Everyone else hears later, since it can give away what someone is.
        self.earned.setdefault(player.name, []).append(name)

    def change_setting(self, player, name, value):
        if self.phase != "lobby":
            return
        if player.id != self.host:
            raise GameError("Only the host can change the settings.")
        setting = SETTINGS.get(name) if isinstance(name, str) else None
        if setting and type(value) is int and value in allowed(setting):
            if name == "map" and value != self.settings["map"]:
                self.map = MAPS[value]
                self._end_practice()
                self.crypts = self._new_crypts()
                self.arena = self._new_arena()
                self._dismiss_bots()
                for p in self.players.values():
                    p.emote = None
                    self._to_spawn(p)
            if name == "firstBoss" and value != self.settings[name]:
                self.boss_games = 0
            changed = value != self.settings[name]
            self.settings[name] = value
            if name == "barrows" and changed:
                self.crypts = self._new_crypts()
                self._dismiss_bots()

    def pick_team(self, player, who, team):
        """The host puts someone on a team in the arena."""
        if self.phase != "lobby" or not self.arena:
            return
        if player.id != self.host:
            raise GameError("Only the host can pick the teams.")
        chosen = self.players.get(who) if type(who) is int else None
        if chosen and type(team) is int and team in arena.TEAMS:
            chosen.team = team

    def pick_loadout(self, player, weapons):
        """Which weapons they take into the arena. Too late once they are fighting."""
        if self.arena and self.phase == "play" and not player.watching:
            return
        if arena.is_loadout(weapons):
            player.loadout = list(weapons)

    def _dismiss_bots(self):
        """They don't race in the Barrows, so they go when the host picks that."""
        bots = [p for p in self.players.values() if p.bot]
        if self.race and bots:
            for bot in bots:
                self.players.pop(bot.id)
            self._announce("The bots have left. They can't play in the race.")

    def practise(self, player, kind):
        """The host brings in a group event for fun, or sends it away with None."""
        if self.phase != "lobby":
            return
        if player.id != self.host:
            raise GameError("Only the host can bring in a group event.")
        if self.crypts or self.arena or not (kind is None or (type(kind) is str and kind in boss.NAMES)):
            return
        self._end_practice()
        if kind:
            self._land_boss(kind)

    def _end_practice(self):
        if self.boss:
            self.boss = None
            for p in self.players.values():
                p.fighting = False
                p.prayer, p.jad_hits, p.frozen = None, 0, 0

    def next_boss(self):
        """Which boss comes next: the one the host chose, then the others in turn, with no repeats until all have come."""
        kinds = list(boss.NAMES)
        return kinds[(self.settings["firstBoss"] + self.boss_games) % len(kinds)]

    def players_needed(self):
        """Enough that one kill can never win the game. Anyone can race alone, against the clock."""
        if self.race:
            return 1
        if self.arena:
            return 2
        return max(MIN_PLAYERS, 2 * self.settings["imposters"] + 2)

    def start(self, player):
        if self.phase != "lobby":
            return
        if player.id != self.host:
            raise GameError("Only the host can start the game.")
        if len(self._here()) < self.players_needed():
            raise GameError(f"You need at least {self.players_needed()} players.")
        empty = self.arena and self.arena.empty_team()
        if empty:
            raise GameError(f"Nobody is on Team {empty}.")
        for p in [p for p in self.players.values() if p.away is not None]:
            self.leave(p)
        everyone = list(self.players.values())
        chosen = [] if self.race or self.arena else random.sample(everyone, self.settings["imposters"] or imposters_for(len(everyone)))
        # Imposters get a list of their own too, to pretend with.
        for p, tasks in zip(everyone, deal_lists(len(everyone))):
            p.tasks = [] if self.crypts or self.arena else tasks
            p.imposter = p in chosen
            p.trapdoor_wait = 0
            p.alive = True
            p.known_dead = False
            p.bell_used = False
            p.running = True
            p.thirsty = False
            p.pools_used = set()
            p.pool_wait = POOL_WAIT
            p.parts_done = Counter()
            p.stats = Counter()
            p.prayer, p.jad_hits = None, 0
            p.clue = p.bounty = None
        self.play_ticks = 0
        self.boss = None
        self.boss_kind = self.next_boss()
        self.boss_came = self.boss_slain = False
        if self.crypts:
            self.crypts.start(everyone)
        if self.settings["weather"] and not self.race and not self.arena:
            self.weather.begin(list(KINDS)[self.settings["weather"] - 1])
            self._announce(COMING[self.weather.kind])
        self._resume(min(FIRST_WAIT, ticks(self.settings["killWait"])))
        if self.arena:
            self.arena.start(everyone)

    def play_again(self, player):
        if self.phase != "over":
            return
        if player.id != self.host:
            raise GameError("Only the host can do that.")
        self._to_lobby()
        for p in self.players.values():
            p.imposter = False
            p.alive = True
            p.known_dead = False
            p.watching = False
            p.tasks = []
            p.parts_done = Counter()
            p.freeze_wait = 0
            p.freeze_used = False
            self._to_spawn(p)

    def _resume(self, kill_wait=None):
        """Begin or continue play, with everyone back at the bank."""
        if kill_wait is None:
            kill_wait = ticks(self.settings["killWait"])
        self.phase = "play"
        self.voting = False
        self.bodies = []
        self.tracks = []
        self.casts = []
        self.votes = {}
        self.meeting = None
        self.result = None
        self.scene = None
        self.bell_wait = ticks(self.settings["bellWait"])
        self._end_sabotage()
        self._end_teleblock()
        if self.boss:
            self.boss.wait()
        if self.hunt:
            self.hunt.regroup()
        # New places each time, so nobody reads anything into who stands where.
        seats = random.sample(range(len(self.players)), len(self.players))
        for p, seat in zip(self.players.values(), seats):
            p.seat = seat
            p.kill_wait = kill_wait
            if p.bounty not in [q.id for q in self._living()]:
                self._new_bounty(p)
            p.freeze_wait = ticks(self.settings["freezeWait"])
            p.freeze_used = False
            self._to_spawn(p)
            self._refresh(p)

    def _new_bounty(self, player):
        """Someone for a PKer to go after. Killing them makes the next cooldown shorter."""
        prey = [p.id for p in self._living() if not p.imposter]
        hunting = player.imposter and player.alive and self.settings["bounty"] and prey
        player.bounty = random.choice(prey) if hunting else None

    def _refresh(self, player):
        """Full run energy, and running again if they only stopped for lack of it."""
        player.energy = MAX_ENERGY
        player.running = player.running or player.tired
        player.tired = False

    def _to_spawn(self, player):
        player.x, player.y = self.map.spawns[player.seat]
        player.frozen = player.iced = 0
        self._stand_still(player)

    def _stand_still(self, player):
        player.task = None
        player.at_table = player.at_orb = player.at_bank = False
        player.blocked = False
        player.fighting = False
        player.emote = None
        player.goal = None
        player.errand = None
        player.following = player.specing = player.sparring = None
        player.path.clear()
        player.steps = []

    def _living(self):
        return [p for p in self.players.values() if p.alive]

    def task_progress(self):
        """Finished and total parts of tasks. The dead still count, and can still do theirs.

        Killing the King Black Dragon is worth as much as a part from every
        skiller, whoever fought, so the bar says nothing about who did.
        """
        if self.hunt:
            return self.hunt.progress()
        adventurers = [p for p in self.players.values() if not p.imposter and not p.watching]
        total = PARTS_EACH * len(adventurers)
        return min(total, sum(p.parts_done.total() for p in adventurers) + self.boss_slain * len(adventurers)), total

    def _check_winner(self):
        if self.phase not in ("play", "meeting", "result") or self.race:
            return
        if self.arena:
            self.arena.check()
            return
        imposters = sum(p.imposter for p in self._living())
        if imposters == 0:
            self._finish("adventurers", "No PKers are left.")
        elif not self.hunt and self.task_progress()[0] >= self.task_progress()[1]:
            self._finish("adventurers", "Every task is finished.")
        elif imposters * 2 >= len(self._living()):
            self._finish("imposters", "Too few skillers are left to stop them.")

    def win_race(self, player):
        """They opened the chest first."""
        self._finish(player.id, f"{player.name} was the first to open the chest.")

    def open_chest(self, player):
        """The same, but for all the skillers, when there are PKers about"""
        self._finish("adventurers", f"{player.name} opened the chest.")

    def _finish(self, winner, reason, burned=False):
        """winner: "adventurers", "imposters", in a race someone's id, or in the arena "team1", "team2" or "draw"."""
        self.winner, self.win_reason = winner, reason
        self.phase = "over"
        self.ended_at, self.last_boss = self.tick_count, self.boss
        self.boss = None
        self._end_sabotage()
        self._end_teleblock()
        if self.arena:
            self.arena.finish()
        for p in self.players.values():
            p.visitor = p.clue = p.prayer = None
            self._stand_still(p)
            if winner == "imposters" and p.imposter:
                self._achieve(p, "wins")
                if not p.stats["against"]:
                    self._achieve(p, "untouched")
                p.inbox.append({"name": None, "text": f"PKer wins: {p.skills[progress.WINS]}", "ghost": False})
            if winner == "adventurers" and not p.imposter:
                self._achieve(p, "skillerWins")
            if self.race and winner == p.id:
                self._achieve(p, "raceWins")
            if self.arena and winner == f"team{p.team}" and p.id in self.arena.fighters:
                self._achieve(p, "arenaWins")  # Even if they fell on the way
                p.inbox.append({"name": None, "text": f"PvP arena wins: {progress.count_of(p.skills, 'arenaWins')}", "ghost": False})
            if self.map is WILDERNESS and winner == ("imposters" if p.imposter else "adventurers"):
                self._achieve(p, "wildyWins")
            if not p.imposter:
                # Not before now, as it would tell them that they were right.
                for _ in range(p.stats["rightVotes"]):
                    self._achieve(p, "rightVotes")
            if p.alive and not self.race and not self.arena:
                self._achieve(p, "burned" if burned and not p.imposter else "survived")
                if self.hunt:
                    self._achieve(p, "barrows")
        for name, things in self.earned.items():
            *most, last = things
            self._announce(f"{name} has unlocked the {', '.join(most) + ' and ' if most else ''}{last}!")
        self.earned = {}

    # ----- Player actions -----

    def freeze_targets(self, player):
        """The skillers a PKer could cast ice barrage on, nearest first.

        It only has to see them, so counters do not get in the way. In the lobby,
        anyone with the ancient staff can cast it on anyone, just for show.
        """
        fun = self.phase == "lobby" and player.gear["weapon"] == "staff"
        if not self.settings["freezeTime"] or not (fun or (self._can_act(player) and player.imposter)):
            return []
        sight = self.sight(player)
        near = [
            p
            for p in self._living()
            if p is not player and not p.imposter and p.tile in sight and apart(p.tile, player.tile) <= self.settings["freezeReach"]
        ]
        return sorted(near, key=lambda p: apart(p.tile, player.tile))

    def freeze(self, player, chosen=None):
        """Cast ice barrage, once a round. It holds them in place, unless it splashes.

        It has nothing to do with when they can kill.
        """
        victim = next((p for p in self.freeze_targets(player) if chosen is None or p.id == chosen), None)
        fun = self.phase == "lobby"
        if victim is None or player.freeze_wait > 0 or (player.freeze_used and not fun):
            return
        self._stand_still(player)
        player.emote, player.emote_at = "barrage", self.tick_count
        splash = random.random() < SPLASH_CHANCE
        number = self.casts[-1].id + 1 if self.casts else self.tick_count
        self.casts.append(Cast(number, player.id, victim.id, *victim.tile, splash, self.tick_count))
        if fun:
            player.freeze_wait = CAST_LENGTH
            if not splash:
                victim.iced = CAST_LENGTH
            return
        player.freeze_used = True
        if splash:
            news = [(player, f"Your ice barrage splashed on {victim.name}."), (victim, "An ice barrage splashed on you!")]
        else:
            victim.frozen = ticks(self.settings["freezeTime"])
            victim.path.clear()
            victim.goal = victim.errand = victim.following = None
            self._achieve(player, "frozen")
            news = [(player, f"You froze {victim.name}!"), (victim, "You have been frozen!")]
        for p, text in news:
            p.inbox.append({"name": None, "text": text, "ghost": False})

    def walk(self, player, x, y):
        """Remember the click. It takes effect on the next tick."""
        if self.phase in ("meeting", "result") or type(x) is not int or type(y) is not int:
            return
        if 0 <= x < self.map.width and 0 <= y < self.map.height:
            player.goal = (x, y)
            player.errand = None
            player.following = player.specing = player.sparring = None
            if self.arena:
                self.arena.stop(player)
            player.task = None  # Walking away gives up on it.
            player.at_table = player.at_orb = player.at_bank = False

    def go_and_do(self, player, action, x, y):
        """Walk up to something on the map, then use it.

        What happens on arrival goes through the same checks as the buttons, so
        this never tells anyone whether something out of sight is there.
        """
        if not isinstance(action, str) or action not in ("task", "repair", "report", "bell", "trapdoor", "table", "pool", "orb", "bank", "boss", "dummy", "dummySpec", *RACE_ACTIONS, "look"):
            return
        self.walk(player, x, y)
        if player.goal is not None:
            player.errand = (action, player.goal)

    def _arrive(self, player):
        action, (x, y) = player.errand
        player.errand = None
        if action == "task":
            self.open_task(player, next((k for k, spots in self.map.stations.items() if (x, y) in spots), None))
        elif action == "repair":
            self.repair(player)
        elif action == "report":
            self.report(player)
        elif action == "bell":
            self.ring_bell(player)
        elif action == "table":
            self.look_at_table(player, True)
        elif action == "orb":
            self.look_into_orb(player, True)
        elif action == "bank":
            self.open_bank(player, True)
        elif action == "pool":
            self.use_pool(player)
        elif action == "boss":
            self.attack(player)
        elif action in ("dummy", "dummySpec"):
            self.spar(player, (x, y), action == "dummySpec")
        elif action in RACE_ACTIONS:
            if self.crypts:
                self.crypts.do(player, action)
        elif action == "look":
            pass  # Bots go to places just to see who is there.
        else:
            self.use_trapdoor(player)

    def follow(self, player, target_id):
        """Keep walking after someone, for as long as they are in sight."""
        target = self.players.get(target_id) if type(target_id) is int else None
        if self.phase in ("meeting", "result") or target in (None, player) or not self.can_see(player, target):
            return
        player.following = target.id
        player.specing = player.sparring = None
        if self.arena:
            self.arena.stop(player)
        player.goal = None
        player.errand = None
        player.task = None
        player.at_table = player.at_orb = player.at_bank = False

    def spec(self, player, target_id):
        """Run up to someone, or near enough, and use a special attack, in the lobby. It does nothing to them."""
        if self.phase != "lobby" or player.gear["weapon"] not in SPECS:
            return
        self.follow(player, target_id)
        if player.following is not None and player.following == target_id:
            player.specing = target_id
            if self._in_spec_reach(player, self.players[target_id]):
                player.following = None  # They can shoot from where they are.
                player.path.clear()

    def _in_spec_reach(self, player, target):
        reach = SPEC_REACH.get(player.gear["weapon"])
        return bool(reach) and target.tile in self.map.sight_from(*player.tile, reach) and self.map.clear_shot(player.tile, target.tile)

    def special_hits(self, weapon):
        return SPECS[weapon]()

    def best_hits(self, weapon, hits):
        return best_hits(weapon, hits)

    def show_hits(self, player, target, kind, hits, special, best):
        self.specs.append(Spec(f"{self.tick_count}-{player.id}-{target.id}", player.id, target.id, kind, hits, self.tick_count, special, best))

    def show_barrage(self, player, target, splash):
        player.emote, player.emote_at = "barrage", self.tick_count
        number = self.casts[-1].id + 1 if self.casts else self.tick_count
        self.casts.append(Cast(number, player.id, target.id, target.x, target.y, splash, self.tick_count))

    def fall(self, player):
        """Someone is beaten in the arena, where there is nothing to find out about it."""
        player.alive = False
        player.known_dead = True
        self._stand_still(player)
        player.frozen = 0
        self.bodies.append(Body(player.id, player.name, player.x, player.y, boss=True, at=self.tick_count))

    def can_hit_dummy(self, player, dummy, tile):
        """Whether what they hold reaches a dummy from a tile"""
        reach = arena.WEAPONS.get(player.gear["weapon"], arena.FISTS).reach
        return dummy in self.map.dummies and dummy in self.map.sight_from(*tile, reach) and apart(tile, dummy) <= reach and self.map.clear_shot(tile, dummy)

    def spar(self, player, dummy, special=False):
        """Start hitting a dummy, in the lobby. They keep at it until they do something else."""
        if self.phase != "lobby" or not self.can_hit_dummy(player, dummy, player.tile):
            return
        self._stand_still(player)
        player.sparring = dummy
        player.spar_special = special and player.gear["weapon"] in MOST

    def _tick_dummies(self):
        for player in self.players.values():
            at_once = player.spar_special and player.gear["weapon"] == "maul"
            if not player.sparring or player.steps or (self.tick_count < player.spar_ready and not at_once):
                continue
            if player.task or player.visitor or not self.can_hit_dummy(player, player.sparring, player.tile):
                player.sparring = None
                continue
            item = player.gear["weapon"]
            weapon = arena.WEAPONS.get(item, arena.FISTS)
            special, player.spar_special = player.spar_special, False
            if special:  # Always as hard as it can be
                hits = MOST[item]
                best = [hit >= 10 for hit in hits]
            else:
                hits = [weapon.hit()]
                best = [False]
            player.spar_ready = max(player.spar_ready, self.tick_count + SPEC_LENGTH) if at_once else self.tick_count + max(SPEC_LENGTH, weapon.speed)
            (x, y), dummy = player.tile, player.sparring
            dx, dy = dummy[0] - x, dummy[1] - y
            player.facing = ((dx > 0) - (dx < 0), 0) if abs(dx) >= abs(dy) else (0, (dy > 0) - (dy < 0))
            player.emote = None
            if special and item == "staff":
                player.emote, player.emote_at = "barrage", self.tick_count
                number = self.casts[-1].id + 1 if self.casts else self.tick_count
                self.casts.append(Cast(number, player.id, None, *dummy, False, self.tick_count))
            self.specs.append(Spec(f"{self.tick_count}-{player.id}-dummy", player.id, None, item or "fists", hits, self.tick_count, special, best, dummy))

    def _tick_specs(self):
        self.specs = [spec for spec in self.specs if self.tick_count - spec.at < SPEC_LENGTH]
        for player in self.players.values():
            if player.specing is None or (player.emote in SPECS and player.gear["weapon"] != "maul"):
                continue
            target = self.players.get(player.specing)
            weapon = player.gear["weapon"]
            if target is None or weapon not in SPECS:
                player.specing = None
                continue
            if player.following is not None:
                if weapon in SPEC_REACH:
                    if not self._in_spec_reach(player, target):
                        continue
                elif player.tile != target.tile and [tuple(t) for t in self.map.find_path(player.tile, target.tile)] != [target.tile]:
                    continue  # Still on the way
                player.following = None
                player.path.clear()
                if player.steps:
                    continue  # Those are drawn first, so strike on the next tick, even if they run.
            self._stand_still(player)
            dx, dy = target.x - player.x, target.y - player.y
            if dx or dy:
                player.facing = ((dx > 0) - (dx < 0), 0) if abs(dx) >= abs(dy) else (0, (dy > 0) - (dy < 0))
            player.emote, player.emote_at = weapon, self.tick_count
            hits = SPECS[weapon]()
            self.specs.append(Spec(f"{self.tick_count}-{player.id}", player.id, target.id, weapon, hits, self.tick_count))

    def do_emote(self, player, kind):
        """Act something out, for anyone who can see. Moving cuts it short."""
        if self.phase in ("meeting", "result") or player.task or player.at_table or player.at_orb or player.at_bank:
            return
        if type(kind) is not str or kind not in EMOTES | {"cape"} and not progress.may_emote(player.skills, kind):
            return
        if kind == "cape" and not player.gear["cape"]:
            return  # Only for someone wearing one
        self._stand_still(player)
        player.emote = kind
        player.emote_at = self.tick_count
        if player.clue and self._can_act(player) and player.clue.act(kind, player.tile):
            self._next_clue(player)

    # ----- Clue scrolls -----

    def _find_clue(self, player, where):
        """Now and then there is a clue scroll. Not in the Barrows, where everyone has a route to follow."""
        if player.bot or not player.alive or player.clue or self.crypts or self.phase != "play" or random.random() >= clues.FOUND:
            return
        player.clue = clues.Clue(self.map, self.settings["clueSteps"])
        player.inbox.append({"name": None, "text": f"You find a clue scroll {where}! Read it under your tasks.", "ghost": False})

    def can_dig(self, player):
        return bool(self._can_act(player) and player.clue and player.clue.view()["dig"] and not player.task and not player.visitor)

    def dig(self, player):
        """Dig for the next step of a clue scroll, which takes a moment. Moving cuts it short."""
        if self.can_dig(player) and player.emote != "dig":
            self._stand_still(player)
            player.emote, player.emote_at = "dig", self.tick_count

    def _dug(self, player):
        if not self._can_act(player):
            return  # Killed with the spade in their hands
        if player.clue and player.clue.dig(player.tile):
            self._next_clue(player)
        else:
            player.inbox.append({"name": None, "text": "Nothing interesting happens.", "ghost": False})

    def _next_clue(self, player):
        """They have done one step, which was perhaps the last."""
        if not player.clue.finished:
            player.inbox.append({"name": None, "text": "You found the next step of your clue scroll!", "ghost": False})
            return
        player.clue = None
        player.stats["clues"] += 1
        self._achieve(player, "clues")
        self._refresh(player)
        player.energised = ENERGISED
        rare, junk = clues.open_casket()
        text = f"You open the casket and find a {clues.RARES[rare]}!!" if rare else f"You open the casket and find {junk}"
        player.inbox.append({"name": None, "text": text + ("" if text[-1] in "!?" else ".") + " You feel full of energy.", "ghost": False})
        if rare:
            self._achieve(player, rare)

    def lit(self, player):
        """What a flash of lightning shows someone, on top of what they can see. Only roofs hide anything."""
        if not self.weather.flash or not self.outside(player):
            return frozenset()
        return self.map.outdoors if self.settings["roofs"] or self.map.barrows else self.map.everything

    def _leave_tracks(self, player, start):
        """Footprints, wherever the rain gets to. They don't say whose they are."""
        if self.phase != "play" or self.weather.kind != "rain" or not player.alive:
            return
        for (ax, ay), (bx, by) in zip([start, *player.steps], player.steps):
            if (ax, ay) in self.map.outdoors:
                self.tracks.append((ax, ay, bx - ax, by - ay, self.tick_count))

    def can_see(self, player, other):
        if other is player or self.phase in ("lobby", "over") or not player.alive:
            return True
        return other.alive and other.tile in self.sight(player)

    def set_running(self, player, running):
        player.running = bool(running) and player.energy >= RUN_COST
        player.tired = False

    def vision(self, player):
        """How many tiles a living player can see, which depends on their role."""
        if self.in_the_dark(player):
            return DARK_VISION
        reach = self.settings["imposterVision" if player.imposter else "vision"]
        return self.weather.dims(reach) if self.outside(player) else reach

    def outside(self, player):
        """Whether the weather can get to them, which it can't underground"""
        return not self.hunt or not self.hunt.below(player)

    def in_the_dark(self, player):
        """In the Barrows, it is only underground that the candles matter."""
        return self.sabotage == "lights" and not player.imposter and (not self.hunt or self.hunt.below(player))

    def sight(self, player):
        """The tiles a living player can see, with all of the building they are in.

        Only the dark stops skillers from seeing right across a building.
        """
        if self.arena:
            return self.map.everything  # There is nowhere to hide.
        return self.map.sight_from(*player.tile, self.vision(player), not self.in_the_dark(player))

    def _can_act(self, player):
        return self.phase == "play" and player.alive

    def _can_fight(self, player):
        return self.phase == "lobby" or self._can_act(player)  # In the lobby it is only practice.

    def kill_target(self, player):
        """Who an imposter would kill if they did not choose: the nearest."""
        return next(iter(self.kill_targets(player)), None)

    def kill_targets(self, player):
        """The adventurers an imposter could kill from where they stand, nearest first.

        Distance is counted in steps, so walls and counters get in the way, and
        the victim has to be in sight.
        """
        if not self._can_act(player) or not player.imposter:
            return []
        steps = self.map.within_steps(player.tile, self.settings["killReach"], {*self.shut(player), *self.lair()})
        sight = self.sight(player)
        return sorted(
            (p for p in self._living() if not p.imposter and p.tile in steps and p.tile in sight),
            key=lambda p: steps[p.tile],
        )

    def kill(self, player, chosen=None):
        """Kill whoever was chosen by id, if they are still in reach, or else the nearest."""
        targets = self.kill_targets(player)
        victim = next((p for p in targets if chosen is None or p.id == chosen), None)
        if victim is None or player.kill_wait > 0:
            return
        fleeing = victim.running and bool(victim.steps) and self._from_behind(player, victim)
        victim.alive = False
        victim.frozen = 0
        victim.visitor = None
        self._stand_still(victim)
        if self.hunt:
            victim.prayer = None
            self.hunt.runners[victim.id].foe = None
        self.bodies.append(Body(victim.id, victim.name, *victim.tile, killer=player.id, at=self.tick_count))
        player.stats["kills"] += 1
        self._achieve(player, "kills")
        if player.stats["kills"] == 2:
            self._achieve(player, "doubles")
        self._find_clue(player, f"on {victim.name}")
        if self._from_behind(player, victim):
            self._achieve(player, "backstabs")
        if fleeing:
            self._achieve(player, "chased")
        if self.weather.kind == "night":
            self._achieve(player, "nightKills")
        if self.teleblock and self.teleblock == (self.hunt.crypt(victim) if self.hunt else self.map.room_at(*victim.tile)):
            self._achieve(player, "teleblocked")
        player.kill_wait = ticks(self.settings["killWait"])
        if victim.id == player.bounty:
            player.kill_wait = player.kill_wait * (100 - self.settings["bounty"]) // 100
            self._new_bounty(player)
            self._achieve(player, "bounties")
            player.inbox.append({"name": None, "text": f"You claim the bounty on {victim.name}! You can kill again sooner.", "ghost": False})
        self._check_winner()

    def _from_behind(self, player, victim):
        """Whether someone had their back to a player. On one tile, it is if they face the same way."""
        dx, dy = player.x - victim.x, player.y - victim.y
        if dx == dy == 0:
            return player.facing == victim.facing
        return dx * victim.facing[0] + dy * victim.facing[1] < 0

    def trapdoor_exit(self, player):
        """Where the trapdoor next to a player comes out, if they may use one.

        In a game that takes a living imposter. In the lobby anyone may.
        """
        if self.phase != "lobby" and not (self._can_act(player) and player.imposter):
            return None
        if self.hunt:
            return self.hunt.passage(player)
        sight = self.sight(player)
        for door, way_out in self.map.trapdoors.items():
            if apart(door, player.tile) <= 1 and door in sight:
                return way_out
        return None

    def use_trapdoor(self, player):
        way_out = self.trapdoor_exit(player)
        if way_out is None or player.trapdoor_wait > 0:
            return
        self._stand_still(player)
        if self.hunt:
            self.hunt.send(player, way_out)
        player.x, player.y = way_out
        player.trapdoor_wait = TRAPDOOR_WAIT

    def start_sabotage(self, player, kind, place=None):
        if not self._can_act(player) or not player.imposter or self.sabotage or self.sabotage_wait > 0:
            return
        if self.hunt and kind != "lights":  # Which is the candles there
            if kind == "caveIn" and isinstance(place, str) and place in barrows.BROTHERS:
                self.teleblock = place
                self.teleblock_left = CAVE_IN_LENGTH
                self.sabotage_wait = SABOTAGE_WAIT
            elif kind == "restless" and self.hunt.disturb():
                self.sabotage_wait = SABOTAGE_WAIT
            return
        if kind == "teleblock":
            if isinstance(place, str) and place in self.map.doors:
                self.teleblock = place
                self.teleblock_left = TELEBLOCK_LENGTH
                self.sabotage_wait = SABOTAGE_WAIT
            return
        if kind == "events":
            self._send_visitors()
            self.sabotage_wait = SABOTAGE_WAIT
            return
        if not isinstance(kind, str) or kind not in SABOTAGES:
            return
        self.sabotage = kind
        self.sabotage_left = SABOTAGES[kind]["time"]
        self.repaired = {}

    def _end_sabotage(self):
        self.sabotage = None
        self.sabotage_left = None
        self.repaired = {}
        self.sabotage_wait = SABOTAGE_WAIT

    def _end_teleblock(self):
        self.teleblock = None
        self.teleblock_left = 0
        for p in self.players.values():
            p.blocked = False

    def shut(self, player):
        """The doors a player can't walk through at the moment, if they are alive"""
        if self.crypts:
            return self.crypts.shut_to(player)
        return self.map.doors[self.teleblock] if self.teleblock else ()

    def in_the_way(self, player):
        """Tiles their path has to go round: the boss, or the locked doors they know of"""
        runner = self.crypts and self.crypts.runners.get(player.id)
        return runner.known if runner else self.lair()

    def table_in_reach(self, player):
        """Whether a player can use the map table, in a game or just for fun before it."""
        return self._beside(player, self.map.tables)

    def _beside(self, player, spots):
        """In the lobby or a game, and for ghosts as well"""
        if self.phase not in ("lobby", "play"):
            return False
        sight = self.sight(player)
        return any(apart(spot, player.tile) <= 1 and spot in sight for spot in spots)

    def look_at_table(self, player, looking):
        """The map table tells how many people are in each room, but not who."""
        if not looking:
            player.at_table = False
        elif self.table_in_reach(player):
            self._stand_still(player)
            player.at_table = True

    def look_into_orb(self, player, looking):
        """The magic ball shows who is alive, from the moment anyone dies."""
        if not looking:
            player.at_orb = False
        elif self.orb_in_reach(player):
            self._stand_still(player)
            player.at_orb = True

    def orb_in_reach(self, player):
        return not (self.race and self.phase == "play") and self._beside(player, self.map.orbs)  # Nobody dies in a race.

    def vitals(self):
        fresh = {b.id for b in self.bodies}  # Jad's too, though everyone knows about those
        return [{"id": p.id, "alive": p.alive, "known": p.known_dead and p.id not in fresh} for p in self.players.values() if not p.watching]

    def at_pool(self, player):
        """Whether they are beside an energy pool. Ghosts never need one."""
        return (self.phase == "lobby" or self._can_act(player)) and self._pool_beside(player) is not None

    def _pool_beside(self, player):
        return next((spot for spot in self.map.pools if apart(spot, player.tile) <= 1 and spot in self.map.sight_from(*player.tile, 1)), None)

    def pool_ready(self, player):
        """Skillers get one go for each task they finish, and PKers one every so often.

        If PKers could not, then using one would prove you are a skiller.
        """
        if self.phase != "lobby" and not self._can_act(player):
            return False
        return self.phase == "lobby" or (player.pool_wait == 0 if player.imposter else player.thirsty)

    def use_pool(self, player):
        if not self.at_pool(player):
            return
        if not self.pool_ready(player):
            wait = -(-player.pool_wait * 6 // 10)
            raise GameError(f"The pool is empty for another {wait}s." if player.imposter else "Finish a task first, then the pool will fill.")
        if player.energy >= MAX_ENERGY:
            raise GameError("You already have full run energy.")
        self._refresh(player)
        player.thirsty = False
        player.pool_wait = POOL_WAIT
        spot = self._pool_beside(player)
        if self.phase == "play" and spot not in player.pools_used:
            player.pools_used.add(spot)
            if player.pools_used >= set(self.map.pools):
                self._achieve(player, "allPools")

    def head_count(self):
        """People in each room. Bodies count too, so the total never gives away a kill."""
        spots = [p.tile for p in self._living()] + [(b.x, b.y) for b in self.bodies]
        return dict(Counter(room for room in (self.map.room_at(*spot) for spot in spots) if room))

    def repair_in_reach(self, player):
        """The place next to a player where they can help end the sabotage.

        Two different people have to see to the dragon.
        """
        if not self._can_act(player) or not self.sabotage:
            return None
        if self.sabotage == "dragon" and player.id in self.repaired.values():
            return None
        sight = self.sight(player)
        for spot in self.map.repairs[self.sabotage]:
            if spot not in self.repaired and apart(spot, player.tile) <= 1 and spot in sight:
                return spot
        return None

    def repair(self, player):
        spot = self.repair_in_reach(player)
        if spot is None:
            return
        self.repaired[spot] = player.id
        player.stats["repairs"] += 1
        self._achieve(player, "repairs")
        if len(self.repaired) == len(self.map.repairs[self.sabotage]):
            self._end_sabotage()

    def next_part(self, player, task):
        """The activity a player has to do next for a task, or None if it is done."""
        parts = TASKS[task]
        done = player.parts_done[task]
        return parts[done] if done < len(parts) else None

    def station_at(self, player):
        """The first kind of task the player could start here."""
        return next(iter(self.stations_at(player)), None)

    def stations_at(self, player):
        """Every kind of task the player could start here.

        In a game it has to be one they still need. In the lobby anyone can do
        any of them, as often as they like, just for fun.
        """
        for_fun = self.phase == "lobby"
        if not for_fun and (self.phase != "play" or player.imposter):
            return []
        needed = {self.next_part(player, task) for task in player.tasks}
        sight = self.sight(player)
        return [
            kind
            for kind, spots in self.map.stations.items()
            if (for_fun or kind in needed) and any(apart(spot, player.tile) <= 1 and spot in sight for spot in spots)
        ]

    def open_task(self, player, wanted=None):
        """Start the task here, or the wanted one if it is here."""
        kinds = self.stations_at(player)
        kind = wanted if wanted in kinds else next(iter(kinds), None)
        if kind and player.visitor:
            raise GameError("Deal with your visitor first.")
        if kind and player.task is None:
            self._stand_still(player)
            player.task = ACTIVITIES[kind]["make"]()

    # ----- Random events -----

    def _send_visitors(self):
        """Someone turns up for every living player, and interrupts what they are doing.

        That goes for PKers too, or having no visitor would give them away.
        """
        for player in self._living():
            if player.away is not None:
                continue
            player.task = None
            player.at_table = player.at_orb = player.at_bank = False
            beside = [
                (player.x + dx, player.y + dy) for dx, dy in DIRECTIONS if self.map.can_step(player.x, player.y, dx, dy)
            ]
            player.visitor = random.choice(EVENTS)()
            player.visitor_tile = random.choice(beside or [player.tile])

    def answer_visitor(self, player, choice):
        if self._can_act(player) and player.visitor:
            player.visitor.click(choice)

    def answer_door(self, player, choice):
        if self.crypts and self._can_act(player):
            self.crypts.answer(player, choice)

    def _entertain(self, player):
        """One tick of a player's visitor, who acts on the answer as they leave."""
        visitor = player.visitor
        visitor.tick()
        if visitor.won is None:
            return
        if not visitor.leaving:
            visitor.leaving = True
            visitor.left = LAST_WORDS
        if visitor.left > 0:
            return
        player.visitor = None
        if visitor.won:
            player.energy = MAX_ENERGY
            player.energised = ENERGISED
            player.stats["events"] += 1
        else:
            self._stand_still(player)
            player.energy = 0
            player.tired = player.tired or player.running
            player.running = False
            player.x, player.y = random.choice([t for t in self.map.far_from(player.tile) if t not in self.lair()])
            player.frozen = 0

    # ----- The King Black Dragon -----

    def lair(self):
        """The tiles it stands on, which nobody can walk through"""
        return self.boss.tiles if self.boss else ()

    def _land_boss(self, kind=None):
        """It lands somewhere out in the open, but never on top of a body."""
        clear = [spot for spot in self.map.lairs if all(apart(spot, (b.x, b.y)) > 3 for b in self.bodies)]
        if not clear:
            return
        kind = kind or self.boss_kind
        tile = random.choice(clear)
        believed = sum(not p.known_dead for p in self.players.values())  # Nobody learns who is dead from its health.
        self.boss = {"kbd": Boss, "jad": Jad, "zulrah": Zulrah, "hunllef": Hunllef}[kind](tile, self.map.place_near(*tile), max(60, boss.HEALTH_EACH * believed - boss.HEALTH_OFF), self.tick_count)
        if self.phase == "play":
            self.boss_came = True
            self.boss_games += 1  # One that a short game never got to still has its turn.
        self._clear_lair()
        for p in self.players.values():
            p.prayer, p.jad_hits = None, 0
        for_fun = " It's just for practice." if self.phase == "lobby" else ""
        how = {"zulrah": "risen", "hunllef": "appeared"}.get(kind, "landed")
        self._announce(f"{boss.NAMES[kind]} has {how} near the {self.boss.place}!{for_fun}")

    def _clear_lair(self):
        """Everyone gets out of its way."""
        for p in self.players.values():
            if p.tile in self.boss.tiles:
                p.x, p.y = next(t for t in self.map.within_steps(p.tile, 9) if t not in self.boss.tiles)
                p.path.clear()
                p.errand = None
            elif p.path:  # The way there may be round it now.
                p.goal = p.errand[1] if p.errand else p.path[-1]

    def _boss_rises(self):
        """Zulrah comes up again, close to where it first did, if there is room."""
        it = self.boss
        (hx, hy), reach = it.home, boss.ROAMS
        spots = [(hx + dx, hy + dy) for dx in range(-reach, reach + 1) for dy in range(-reach, reach + 1)]
        random.shuffle(spots)
        everywhere = set(self.map._anywhere())
        tries = 0
        for x, y in spots:
            tiles = {(x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)}
            if (x, y) == it.tile or not tiles <= everywhere or any(t in self.map.inside or t in self.map.trapdoors for t in tiles):
                continue
            if any(apart((x, y), (b.x, b.y)) <= 2 for b in self.bodies):
                continue
            # Never where it would cut anywhere off
            if len(self.map.within_steps(self.map.spawns[0], 9999, tiles)) == len(everywhere) - 9:
                it.move((x, y), self.map.place_near(x, y))
                break
            tries += 1
            if tries >= 5:
                break
        self._clear_lair()

    def pray(self, player, kind):
        """Turn on a prayer against Jad, or off if it already is."""
        if self.can_pray(player) and type(kind) is str and kind in (barrows.STYLES if self.crypts else boss.STYLES):
            player.prayer = None if player.prayer == kind else kind

    def foe(self, player):
        """The brother who has come for them, in a race"""
        fights = self.phase == "play" and (player.alive or self.hunt)  # Ghosts can finish their route.
        runner = self.crypts and fights and self.crypts.runners.get(player.id)
        return runner.foe if runner else None

    def can_pray(self, player):
        if self.crypts:
            return self.foe(player) is not None
        it = self.boss
        return bool(self._can_fight(player) and it and it.kind != "kbd" and not it.ending and (player.fighting or it.apart(player.tile) <= boss.GIVE_UP))

    def _land_attack(self):
        """Jad's attack reaches everyone he started it on, unless they are praying against it."""
        attack = self.boss.attack
        for p in self.players.values():
            if p.id not in attack["on"] or not p.alive:
                continue
            blocked = attack["on"][p.id] = p.prayer == attack["kind"]
            if blocked:
                continue
            style = "Magic" if attack["kind"] == "magic" else "Missiles"
            self._boss_hurts(p, f"{boss.SHORT[self.boss.kind]} hit you! You needed Protect from {style}.")
        self._check_winner()

    def _boss_hurts(self, player, how):
        """One hit from a boss that can kill, which everyone hears about if it does"""
        it = self.boss
        player.jad_hits += 1
        left = it.deadly - player.jad_hits
        if left > 0:
            player.inbox.append({"name": None, "text": f"{how} {left} more and you {'go back to the bank' if self.phase == 'lobby' else 'die'}.", "ghost": False})
            return
        if self.phase == "lobby":
            player.jad_hits, player.prayer = 0, None
            self._to_spawn(player)
            player.inbox.append({"name": None, "text": f"{how} That would have killed you, but this is practice. Try again!", "ghost": False})
            return
        player.alive = False
        player.known_dead = True
        player.frozen = 0
        player.visitor = player.prayer = None
        self._stand_still(player)
        self.bodies.append(Body(player.id, player.name, *player.tile, boss=True, at=self.tick_count))
        self._announce(f"{player.name} was killed by {boss.NAMES[it.kind]}!")

    def _tick_zulrah(self, near):
        it = self.boss
        events = it.tick([p.id for p in self._living() if p.fighting and not p.task and not p.visitor], [p.tile for p in near])
        if it.under:
            for p in self.players.values():
                p.fighting = False
        if "attack" in events:
            self._land_attack()
        if "breath" in events and it.breath["kind"] == "tail":
            for p in self._living():
                if it.in_breath(p.tile):
                    self._sting(p, "tail", "Zulrah's tail hit you! Get off the marked tiles.")
        for cloud in it.clouds:
            for p in self._living():
                if p.id not in cloud["hurt"] and apart(p.tile, (cloud["x"], cloud["y"])) <= 1:
                    cloud["hurt"].add(p.id)
                    self._sting(p, "venom", "The venom burns you! Stay out of it.")
        it.hurts = [hurt for hurt in it.hurts if self.tick_count - hurt["at"] < 3]
        if "rise" in events:
            self._boss_rises()
        self._check_winner()

    def _tick_hunllef(self, near):
        it = self.boss
        living = self._living()
        events = it.tick([p.id for p in living if p.fighting and not p.task and not p.visitor], [p.tile for p in near], {p.id: p.tile for p in living})
        if "attack" in events:
            self._land_attack()
        for p in self._living():
            if "breath" in events and it.in_breath(p.tile):
                self._sting(p, "crystal", "Crystals tear into you! Get off the marked tiles.")
            if p.alive and it.caught(p.id, p.tile):
                self._sting(p, "tornado", "A tornado catches you! Keep moving until they fade.")
        it.hurts = [hurt for hurt in it.hurts if self.tick_count - hurt["at"] < 3]
        self._check_winner()

    def _sting(self, player, kind, how):
        hurts = self.boss.hurts
        hurts.append({"id": hurts[-1]["id"] + 1 if hurts else self.tick_count * 100, "on": player.id, "kind": kind, "at": self.tick_count})
        self._boss_hurts(player, how)

    def boss_in_reach(self, player):
        if self.crypts:
            return self.foe(player) is not None
        return bool(self._can_fight(player) and self.boss and not self.boss.ending and not self.boss.under and self.boss.apart(player.tile) <= self.boss_reach(player))

    def boss_reach(self, player):
        """Staves and bows reach a little farther than blades do."""
        weapon = arena.WEAPONS.get(player.gear["weapon"], arena.FISTS)
        return boss.REACH if weapon.style == "melee" else boss.FAR_REACH

    def attack(self, player):
        """Keep hitting it, for as long as they stay near. Stepping aside is no reason to stop."""
        if self.boss_in_reach(player) and not player.fighting:
            if player.visitor:
                raise GameError("Deal with your visitor first.")
            self._stand_still(player)
            player.fighting = True
            if self.crypts:
                player.goal = self.foe(player).tile  # Up to him, if need be
                player.errand = ("boss", player.goal)

    def _tick_boss(self):
        if not self.boss:
            due = self.settings["boss"] and self.play_ticks >= ticks(self.settings["boss"])
            if due and not self.boss_came and self.sabotage != "dragon":  # One dragon at a time
                self._land_boss()
            return
        it = self.boss
        fighters = [p for p in self._living() if p.fighting]
        for p in self._living():
            p.swing_wait = max(0, p.swing_wait - 1)
        if not it.ending:
            for p in fighters:
                if it.apart(p.tile) > boss.GIVE_UP:
                    p.fighting = False
                if p.steps or p.swing_wait or p.task or p.visitor or it.under or not p.fighting or it.apart(p.tile) > self.boss_reach(p):
                    continue
                blow = min(it.health, random.randint(0, boss.HARDEST))
                it.health -= blow
                it.hits.append({"id": it.hits[-1]["id"] + 1 if it.hits else 1, "amount": blow, "at": self.tick_count, "by": p.id})
                p.swing_wait, p.swung = boss.SWING, self.tick_count
                p.stats["boss"] += blow
                dx, dy = it.tile[0] - p.x, it.tile[1] - p.y
                p.facing = ((dx > 0) - (dx < 0), 0) if abs(dx) >= abs(dy) else (0, (dy > 0) - (dy < 0))
            it.hits = [hit for hit in it.hits if self.tick_count - hit["at"] < 3]
            if it.health <= 0:
                it.end("slain")
                if self.phase == "lobby":
                    self._announce(f"{boss.NAMES[it.kind]} is dead! Well practised.")
                else:
                    self.boss_slain = True
                    self._drop_loot()
                    self._announce(f"{boss.NAMES[it.kind]} is dead! Your task bar leaps ahead.")
                self._check_winner()
        if self.phase not in ("play", "lobby"):
            return
        near = [p for p in self._living() if it.apart(p.tile) <= boss.REACH + 1]
        ending = it.ending
        if it.kind == "jad":
            if it.tick([p.id for p in self._living() if p.fighting and not p.task and not p.visitor]):
                self._land_attack()
                if self.phase not in ("play", "lobby"):
                    return
        elif it.kind in ("zulrah", "hunllef"):
            self._tick_zulrah(near) if it.kind == "zulrah" else self._tick_hunllef(near)
            if self.phase not in ("play", "lobby"):
                return
        elif it.tick([p.tile for p in near]):
            for p in near:
                if it.in_breath(p.tile):
                    self._breathe_on(p, it.breath["kind"])
        if it.ending == "gone" and not ending:
            self._announce(f"{boss.NAMES[it.kind]} got bored and left.")
        if it.ending:
            for p in self.players.values():
                p.fighting = False
                p.prayer = None
            if it.left <= 0:
                self.boss = None

    def _drop_loot(self):
        """Everyone who hurt it has their own luck, and the dead do too unless it takes surviving."""
        for p in self.players.values():
            if p.bot or not p.stats["boss"]:
                continue
            slain = f"{self.boss.kind}Slain"
            self._achieve(p, slain)
            if p.skills[progress.WINS + progress.STATS.index(slain)] == 1:
                self._achieve(p, "bosses")  # How many of them they have beaten
            if self.boss.kind in boss.ALIVE_ONLY and not p.alive:
                continue
            for item in boss.DROPS.get(self.boss.kind, ()):
                if random.random() < boss.DROP_CHANCE:
                    p.inbox.append({"name": None, "text": f"Valuable drop: {progress.ITEMS[item]['name']}!", "ghost": False})
                    self._achieve(p, item)

    def _breathe_on(self, player, kind):
        if kind == "fire":
            player.energy = player.energy / 2
            text = "The dragon's fire burns away half your run energy!"
        elif kind == "ice":
            player.frozen = max(player.frozen, boss.FROZEN)
            player.path.clear()
            player.goal = player.errand = player.following = None
            text = "The dragon's icy breath freezes you!"
        else:
            player.swing_wait = boss.SHOCKED
            text = "The dragon's breath shocks you! You can't fight for a moment."
        player.inbox.append({"name": None, "text": text, "ghost": False})

    def close_task(self, player):
        player.task = None

    def click_task(self, player, choice):
        if player.task is not None:
            player.task.click(choice)
            self._finish_task_if_done(player)

    def _finish_task_if_done(self, player):
        task = player.task
        if task.finished:
            counted, task.counted = getattr(task, "counted", False), True
            if not getattr(task, "showing", 0):
                player.task = None  # Some stay open a moment, to show the last pick.
            if counted:
                return
            kind = task.view()["kind"]
            if self.phase == "lobby":
                text = "Task finished! It's just for fun here, so go again if you like."
                player.inbox.append({"name": None, "text": text, "ghost": False})
                return
            player.parts_done[TASK_OF[kind]] += 1
            self._find_clue(player, "as you finish")
            player.thirsty = True
            if player.bot:
                self._check_winner()
                return
            skill, capes = progress.add(player.skills, kind)
            player.skilled = True
            count = player.skills[progress.SKILLS.index(skill)]
            player.inbox.append({"name": None, "text": f"{skill.capitalize()} tasks: {count}", "ghost": False})
            for cape in capes:
                cape = "Max Cape" if cape == "max" else f"{cape.capitalize()} cape"
                text = f"You have earned the {cape}! Put it on at the bank."
                player.inbox.append({"name": None, "text": text, "ghost": False})
                # Everyone else hears later, since only skillers can earn one.
                self.earned.setdefault(player.name, []).append(cape)
            for thing in progress.won_by_task(player.skills, skill) + progress.titles_won(player.skills, "tasks"):
                self._unlocked(player, thing)
            if not player.alive:
                self._achieve(player, "ghostTasks")
            self._check_winner()

    def body_in_reach(self, player):
        if not self._can_act(player):
            return None
        sight = self.sight(player)
        return next(
            (b for b in self.bodies if not b.boss and apart((b.x, b.y), player.tile) <= REPORT_REACH and (b.x, b.y) in sight),
            None,
        )

    def report(self, player):
        body = self.body_in_reach(player)
        if body:
            player.stats["reports"] += 1
            self._achieve(player, "reports")
            if body.killer == player.id:
                self._achieve(player, "selfReports")
            self.found = (player.id, body)
            self._call_meeting(f"{player.name} found the body of {body.name}!")

    def at_bell(self, player):
        return (
            self._can_act(player)
            and not player.bell_used
            and not self.race
            and self.map.bell is not None
            and apart(self.map.bell, player.tile) <= BELL_REACH
        )

    def ring_bell(self, player):
        if self.at_bell(player) and self.bell_wait == 0 and not self.sabotage:
            player.bell_used = True
            self.found = None
            self._call_meeting(f"{player.name} rang the bell!")

    def _call_meeting(self, reason):
        self.phase = "meeting"
        self.weather.flash = False
        self._end_sabotage()
        self._end_teleblock()
        self.meeting = reason
        self.votes = {}
        self.voting = False
        self.timer = ticks(self.settings["discussion"])
        if self.timer == 0:
            self._open_vote()
        for p in self.players.values():
            p.known_dead = not p.alive
            p.visitor = None
            self._stand_still(p)
        self._announce(reason)

    def _open_vote(self):
        self.voting = True
        self.timer = ticks(self.settings["voting"])

    def vote(self, player, target_id):
        """Vote to throw someone out, or for nobody with None."""
        if self.phase != "meeting" or not self.voting or not player.alive or player.id in self.votes:
            return
        if target_id is not None:
            target = self.players.get(target_id) if type(target_id) is int else None
            if target is None or not target.alive:
                return
        self.votes[player.id] = target_id
        if target_id is not None:
            player.stats["votes"] += 1
            player.stats["rightVotes"] += target.imposter
            target.stats["against"] += 1
        self._close_vote_if_done()

    def _close_vote_if_done(self):
        # Nobody waits for someone who has lost connection.
        waiting = [p for p in self._living() if p.away is None and p.id not in self.votes]
        if self.phase == "meeting" and self.voting and self._here() and not waiting:
            self._close_vote()

    def _close_vote(self):
        ranked = Counter(self.votes.values()).most_common(2)
        out = None
        if ranked and (len(ranked) == 1 or ranked[0][1] > ranked[1][1]):
            out = self.players.get(ranked[0][0])  # None if skipping won
        if out:
            out.alive = False
            out.known_dead = True
            text = f"{out.name} is being thrown out."
            self.timer = VOTES_SHOWN + SCENE_LENGTH
        else:
            text = "Nobody was thrown out."
            self.timer = RESULT_LENGTH
            self._announce(text)
        self.phase = "result"
        self.thrown_out = out
        self.result = {
            "text": text,
            "votes": [{"voter": v, "target": t} for v, t in self.votes.items()],
        }

    def _show_ejection(self):
        """The big reveal. Their role is a secret until now."""
        out = self.thrown_out
        verdict = f"{out.name} {'was' if out.imposter else 'was not'} a PKer."
        self.crew.verdict(out)
        if not out.imposter:
            self._achieve(out, "framed")
        self.scene = {"name": out.name, "outfit": out.outfit, "gear": out.gear, "verdict": verdict}
        self.result["text"] = f"{out.name} was thrown out. {verdict}"
        self._announce(self.result["text"])

    # ----- Chat -----

    def can_chat(self, player):
        return self.phase != "play" or not player.alive or self.race is not None or self.arena is not None  # Those have nothing to give away.

    def chat(self, player, text):
        if not isinstance(text, str) or not self.can_chat(player):
            return
        text = " ".join("".join(c for c in text if c.isprintable()).split())[: MAX_CHAT * 2 if player.bot else MAX_CHAT]
        if not text:
            return
        # The dead can only talk to each other until the game is over.
        ghost = not player.alive and self.phase != "over" and not self.arena
        for p in self.players.values():
            if not ghost or not p.alive:
                p.inbox.append({"id": player.id, "name": player.name, "text": text, "ghost": ghost})
        if not player.bot and not ghost:
            self.crew.heard(player, text)

    def _announce(self, text):
        for p in self.players.values():
            p.inbox.append({"name": None, "text": text, "ghost": False})

    # ----- The tick -----

    def tick(self):
        self.tick_count += 1
        self.empty_ticks = 0 if self.players else self.empty_ticks + 1
        for player in list(self.players.values()):
            del player.inbox[:-MAX_INBOX]
            if player.away is not None:
                player.away -= 1
                if player.away <= 0:
                    self.leave(player)
        self.crew.tick()
        if self.phase in ("meeting", "result"):
            self.timer -= 1
            if self.phase == "meeting" and not self.voting and all(p.bot for p in self._living()):
                self.timer = min(self.timer, BOTS_ALONE)  # Nobody else has anything to say.
            if self.phase == "result" and self.thrown_out and self.timer == SCENE_LENGTH:
                self._show_ejection()
            if self.timer <= 0:
                if self.phase == "meeting" and not self.voting:
                    self._open_vote()
                elif self.phase == "meeting":
                    self._close_vote()
                else:
                    self._check_winner()
                    if self.phase == "result":
                        self._resume()
            return
        self.casts = [cast for cast in self.casts if self.tick_count - cast.at < CAST_LENGTH]
        if self.arena and self.phase == "play":
            self.specs = [spec for spec in self.specs if self.tick_count - spec.at < SPEC_LENGTH]
            self.arena.chase()
        dances = self._dances()
        self.tracks = [track for track in self.tracks if self.tick_count - track[4] < TRACKS_LAST]
        for player in self.players.values():
            before = player.tile
            self._move(player, dances.get(player.id))
            self._leave_tracks(player, before)
            if player.visitor:
                if player.steps:  # They keep one step behind you.
                    player.visitor_tile = tuple(player.steps[-2]) if len(player.steps) > 1 else before
                elif max(abs(player.visitor_tile[0] - player.x), abs(player.visitor_tile[1] - player.y)) > 1:
                    player.visitor_tile = player.tile  # You took a trapdoor.
                self._entertain(player)
            if player.emote == "dig" and self.tick_count - player.emote_at == clues.DIG_LENGTH - 1:
                self._dug(player)
            player.energised = max(0, player.energised - 1)
            player.trapdoor_wait = max(0, player.trapdoor_wait - 1)
            player.freeze_wait = max(0, player.freeze_wait - 1)
            if player.task is not None:
                player.task.tick()
                self._finish_task_if_done(player)
        if self.phase == "lobby":
            self._tick_specs()
        for player in list(self.players.values()):
            if player.errand and not player.path and not player.steps:
                try:
                    self._arrive(player)
                except GameError as error:  # Nobody to raise it to, as this is the clock.
                    player.inbox.append({"name": None, "text": str(error), "ghost": False})
        if self.phase == "lobby":
            self._tick_dummies()
        if self.phase == "lobby" and self.boss:
            self._tick_boss()
        if self.phase == "play":
            self.play_ticks += 1
            self.weather.tick()
            (self.arena or self.crypts).tick() if self.arena or self.crypts else self._tick_boss()
            if self.phase != "play":
                return
            for player in self.players.values():
                player.stats["tiles"] += len(player.steps)
                # Neither walking nor working. Nobody expects it of the dead.
                busy = player.steps or player.task or player.at_table or player.at_orb or player.visitor or player.frozen or player.fighting or player.emote == "dig"
                player.stats["wasted"] += player.alive and not busy
            self.bell_wait = max(0, self.bell_wait - 1)
            if self.teleblock:
                self.teleblock_left -= 1
                if self.teleblock_left <= 0:
                    self._end_teleblock()
            if not self.sabotage:
                self.sabotage_wait = max(0, self.sabotage_wait - 1)
            elif self.sabotage_left is not None:
                self.sabotage_left -= 1
                if self.sabotage_left <= 0:
                    self._finish("imposters", "Elvarg burned the bank down.", burned=True)
            for player in self.players.values():
                player.kill_wait = max(0, player.kill_wait - 1)
                player.pool_wait = max(0, player.pool_wait - 1)

    def gliding(self, player):
        """Whether nothing is in their way, as they are a ghost. The brothers still hold on to theirs."""
        return self.phase == "play" and not player.alive and not self.foe(player)

    def _dances(self):
        """The steps of any two people who are following each other, by their ids.

        Each heads for where the other just was, so they go round and round a
        square of four tiles, always on opposite corners of it.
        """
        dances = {}
        for a in self.players.values():
            b = self.players.get(a.following)
            if not b or b.following != a.id or a.id > b.id or a.specing or b.specing or not (self.can_see(a, b) and self.can_see(b, a)):
                continue
            if max(abs(a.x - b.x), abs(a.y - b.y)) > 1:
                continue  # They walk up to each other first.
            pace = 2 if a.running and b.running else 1
            shut = {*self.shut(a), *self.shut(b), *self.lair()}
            for left, top in ((x, y) for y in (max(a.y, b.y) - 1, min(a.y, b.y)) for x in (max(a.x, b.x) - 1, min(a.x, b.x))):
                ring = [(left, top), (left + 1, top), (left + 1, top + 1), (left, top + 1)]
                if not all(self.map.is_open(*tile) and tile not in shut for tile in ring):
                    continue
                i, j = ring.index(a.tile), ring.index(b.tile)
                # As many steps as they can that end on opposite corners. From
                # the same tile at a walk there are none, so one sets off first.
                ways = [(m, n) for m in range(pace + 1) for n in range(pace + 1) if (i + m - j - n) % 4 == 2]
                m, n = max(ways, key=sum, default=(1, 0))
                dances[a.id] = [ring[(i + step) % 4] for step in range(1, m + 1)]
                dances[b.id] = [ring[(j + step) % 4] for step in range(1, n + 1)]
                break
            else:
                if abs(a.x - b.x) + abs(a.y - b.y) == 1:  # Too narrow for that, so they swap places.
                    dances[a.id], dances[b.id] = [b.tile], [a.tile]
        return dances

    def _move(self, player, dance=None):
        if dance is not None:
            player.path = deque(dance)
        elif player.following is not None:
            target = self.players.get(player.following)
            if target and self.can_see(player, target):
                # Stop one tile short, so they do not stand on top of them.
                path = self.map.glide(player.tile, target.tile) if self.gliding(player) else self.map.find_path(player.tile, target.tile, self.in_the_way(player))
                player.path = deque(path[:-1])
            else:
                player.following = None  # Lost them, so go to where they last were.
        if player.goal is not None:
            path = None
            if self.gliding(player):
                goal = player.goal
                if player.errand and player.errand[0] != "dig":  # On their feet beside it, so nobody can be stuck in a wall with them
                    x, y = goal
                    beside = [t for t in ((x + i, y + j) for i in (-1, 0, 1) for j in (-1, 0, 1)) if self.map.is_open(*t) and goal in self.map.sight_from(*t, 1)]
                    goal = min(beside, key=lambda t: apart(t, player.tile), default=goal)
                path = self.map.glide(player.tile, goal)
            elif player.errand and self.foe(player) and player.errand[0] == "boss":
                path = self.map.path_where(player.tile, lambda t: apart(t, self.foe(player).tile) <= 1, self.in_the_way(player))
            elif player.errand and player.errand[0] == "boss" and self.boss:
                path = self.map.path_where(player.tile, lambda t: self.boss.apart(t) <= self.boss_reach(player), self.lair())
            elif player.errand and player.errand[0] in ("dummy", "dummySpec"):
                path = self.map.path_where(player.tile, lambda t: self.can_hit_dummy(player, player.goal, t), self.in_the_way(player))
            if path is None:
                find = self.map.path_beside if player.errand and player.errand[0] != "dig" else self.map.find_path
                path = find(player.tile, player.goal, self.in_the_way(player))
            player.path = deque(path)
            player.goal = None
        if player.frozen:
            player.frozen -= 1
            if player.path:
                if player.following is None and dance is None:  # They asked to go somewhere.
                    player.inbox.append({"name": None, "text": "A magical force stops you from moving.", "ghost": False})
                player.path.clear()
                player.errand = player.following = None
        pace = 2 if player.running else 1
        player.steps = []
        player.blocked = False
        shut = self.shut(player) if player.alive else ()
        while player.path and len(player.steps) < pace:
            if player.path[0] in shut:
                player.blocked = True  # They wait there, and walk on when it opens.
                break
            player.steps.append(player.path.popleft())
        player.iced = 0 if player.steps else max(0, player.iced - 1)
        if player.steps:
            (ax, ay), (bx, by) = ([player.tile] + player.steps)[-2:]
            # As people are drawn, sideways unless they go straight up or down
            player.facing = ((bx > ax) - (bx < ax), 0) if bx != ax else (0, (by > ay) - (by < ay))
            player.x, player.y = player.steps[-1]
        if player.steps or self.tick_count - player.emote_at >= {"barrage": CAST_LENGTH, "dig": clues.DIG_LENGTH, **dict.fromkeys(SPECS, SPEC_LENGTH)}.get(player.emote, EMOTE_LENGTH):
            player.emote = None
        endless = self.settings["imposterEnergy" if player.imposter else "energy"] and self.phase == "play"
        if endless or not player.alive:
            self._refresh(player)  # Ghosts never tire.
        elif len(player.steps) == 2:
            player.energy = max(0, player.energy - (0 if player.energised else RUN_COST))
            if player.energy < RUN_COST:
                player.running = False
                player.tired = True
        else:
            player.energy = min(MAX_ENERGY, player.energy + REST_GAIN)

    # ----- What each player is told -----

    def state_for(self, player):
        """Everything one player may know this tick, and nothing more.

        This is what stops cheating with browser tools: roles, deaths and
        players out of sight must never be sent to someone who should not know.
        """
        playing = self.phase not in ("lobby", "over")
        sees_all = not playing or not player.alive or self.arena is not None
        sight = None if sees_all else self.sight(player) | self.lit(player)
        # Where people were when a meeting was called would give things away.
        closed = self.phase in ("meeting", "result")

        def role_known(p):
            return self.phase == "over" or (playing and player.imposter and p.imposter)

        def seconds(count):
            return -(-count * 6 // 10)

        targets = self.kill_targets(player)
        body = self.body_in_reach(player)
        station = self.station_at(player)
        way_out = self.trapdoor_exit(player)
        done, total = self.task_progress()
        shut = [spot for spot in self.shut(player) if sees_all or player.imposter or spot in sight]
        return {
            "type": "state",
            "tick": self.tick_count,
            "phase": self.phase,
            "host": self.host,
            "needed": max(0, self.players_needed() - len(self._here())),
            "settings": dict(self.settings),
            "seconds": seconds(self.timer),
            "roster": [
                {
                    "id": p.id,
                    "name": p.name,
                    "outfit": p.outfit,
                    "gear": p.gear,
                    "titleColor": p.title_color,
                    "packColor": p.pack_color,
                    "crystalColor": p.crystal_color,
                    "out": p.known_dead if self.phase != "over" else not p.alive,
                    "imposter": p.imposter if role_known(p) else None,
                    "voted": p.id in self.votes,
                    "away": p.away is not None,
                    "bot": p.bot is not None,
                    "watching": p.watching,
                    "team": p.team if self.arena else None,
                }
                for p in self.players.values()
            ],
            "players": [
                {
                    "id": p.id,
                    "x": p.x,
                    "y": p.y,
                    # Leave out where they came from if that was out of sight.
                    "steps": [t for t in p.steps if p is player or sees_all or t in sight],
                    "ghost": sees_all and not p.alive,
                    "emote": {"kind": p.emote, "ticks": self.tick_count - p.emote_at} if p.emote else None,
                    "prayer": p.prayer,
                    "facing": p.facing if p.emote in SPECS else None,
                    "frozen": p.frozen > 0 or p.iced > 0,
                    "swung": p.swung == self.tick_count and (self.boss or self.crypts or self.arena) is not None,
                }
                for p in self.players.values()
                if p is player or ((self.can_see(player, p) or (p.alive and not sees_all and p.tile in sight)) and not closed)
            ],
            "bodies": [
                {"id": b.id, "name": b.name, "x": b.x, "y": b.y, "boss": b.boss}
                for b in self.bodies
                if not closed and (sees_all or (b.x, b.y) in sight)
            ],
            # Whoever's death ended it, for everyone to see before the end scene
            "final": [b.id for b in self.bodies if b.at == self.ended_at] if self.phase == "over" else [],
            "casts": [
                {"id": cast.id, "x": cast.x, "y": cast.y, "splash": cast.splash}
                for cast in self.casts
                if not closed and (sees_all or (cast.x, cast.y) in sight)
            ],
            "specs": [{"id": spec.id, "by": spec.by, "target": spec.target, "kind": spec.kind, "hits": spec.hits, "best": spec.best or best_hits(spec.kind, spec.hits), "special": spec.special, "spot": spec.spot} for spec in self.specs] if self.phase == "lobby" or self.arena else [],
            "visitors": [
                {"id": p.id, "kind": p.visitor.view()["kind"], "x": p.visitor_tile[0], "y": p.visitor_tile[1]}
                for p in self.players.values()
                if p.visitor and (p is player or sees_all or p.visitor_tile in sight)
            ],
            "boss": self._boss_view(player, set() if closed else sight),
            "race": self.crypts.view(player, sight) if self.crypts else None,
            "arena": self.arena.view(player) if self.arena else None,
            "weather": self.weather.view() if self.phase == "play" and self.outside(player) else None,
            "tracks": sorted([x, y, dx, dy, self.tick_count - at] for x, y, dx, dy, at in self.tracks if not closed and (sees_all or (x, y) in sight)),
            "sabotage": {
                "kind": self.sabotage,
                "seconds": None if self.sabotage_left is None else seconds(self.sabotage_left),
                "left": [spot for spot in self.map.repairs[self.sabotage] if spot not in self.repaired],
                "helped": player.id in self.repaired.values(),
            }
            if self.sabotage
            else None,
            # Doors out of sight are a surprise.
            "teleblock": {"doors": shut, "seconds": seconds(self.teleblock_left)} if shut and not self.crypts else None,
            "sight": None if sees_all else self._sight_rows(player),
            "meeting": self.meeting if self.phase in ("meeting", "result") else None,
            "voting": self.phase == "meeting" and self.voting,
            "result": self.result if self.phase == "result" else None,
            "scene": self.scene if self.phase == "result" else None,
            "winner": self.winner,
            "winReason": self.win_reason,
            "summary": self._summary() if self.phase == "over" else None,
            "taskBar": {"done": done, "total": total} if self.phase != "lobby" and not self.race and not self.arena else None,
            "you": {
                "running": player.running,
                "energy": int(player.energy),
                "goal": player.path[-1] if player.path else None,
                "alive": player.alive,
                "imposter": player.imposter if playing else None,
                "killWait": seconds(player.kill_wait) if player.imposter else 0,
                "targets": [{"id": p.id, "name": p.name} for p in targets],
                "bounty": player.bounty if player.imposter and player.alive and playing else None,
                "barrage": {
                    "used": player.freeze_used,
                    "seconds": seconds(player.freeze_wait),
                    "targets": [{"id": p.id, "name": p.name} for p in self.freeze_targets(player)],
                }
                if self.settings["freezeTime"] and ((self.phase == "lobby" and player.gear["weapon"] == "staff") or (player.imposter and self._can_act(player)))
                else None,
                "frozen": seconds(player.frozen),
                "canFight": self.boss_in_reach(player) and not player.fighting,
                "fighting": player.fighting,
                "canPray": self.can_pray(player),
                "prayer": player.prayer,
                "jadHits": player.jad_hits,
                "trapdoor": self.map.room_at(*way_out) if way_out else None,
                "canSabotage": self._can_act(player) and player.imposter and not self.sabotage,
                "sabotageWait": seconds(self.sabotage_wait) if player.imposter else 0,
                "repair": self.repair_in_reach(player) is not None,
                "trapdoorWait": seconds(player.trapdoor_wait),
                "body": body.name if body else None,
                "bell": self.at_bell(player),
                "bellWait": seconds(self.bell_wait),
                "tasks": [
                    {"task": task, "done": player.parts_done[task], "parts": TASKS[task]}
                    for task in player.tasks
                ]
                if playing
                else [],
                "station": station,
                "clue": player.clue.view() if player.clue and player.alive else None,
                "canDig": self.can_dig(player),
                "task": player.task.view() if player.task else None,
                "visitor": {**player.visitor.view(), "won": player.visitor.won, "seconds": seconds(player.visitor.left)}
                if player.visitor
                else None,
                "energised": player.energised > 0,
                "atPool": self.at_pool(player),
                "poolReady": self.pool_ready(player),
                "poolWait": seconds(player.pool_wait) if player.imposter else 0,
                "canChat": self.can_chat(player),
                "voted": player.id in self.votes,
                "watching": player.watching,
                "blocked": player.blocked,
                "canTable": not player.at_table and self.table_in_reach(player),
                "table": self.head_count() if player.at_table else None,
                "canOrb": not player.at_orb and self.orb_in_reach(player),
                "vitals": self.vitals() if player.at_orb else None,
                "sparring": player.sparring,
                "canBank": not player.at_bank and self.at_booth(player),
                "atBank": player.at_bank,
            },
        }

    def _boss_view(self, player, sight):
        """Everyone hears where it is and how it is doing, but only sees the fight from near it."""
        it = self.boss
        if self.phase == "over" and self.tick_count - self.ended_at < LAST_LOOK:
            it = self.last_boss  # It does not vanish while its last blow is shown.
        if not it:
            return None
        seen = sight is None or not it.tiles.isdisjoint(sight)
        return {
            "kind": it.kind,
            "x": it.tile[0],
            "y": it.tile[1],
            "place": it.place,
            "health": -(-100 * it.health // it.full),
            "seconds": -(-it.left * 6 // 10),
            "ending": it.ending,
            "deadly": it.deadly if it.kind != "kbd" else None,
            "form": it.form,
            "under": it.under > 0,
            "clouds": [{"x": c["x"], "y": c["y"], "left": c["left"]} for c in it.clouds if sight is None or any(apart((c["x"], c["y"]), t) <= 1 for t in sight)],
            "storms": [{"id": s["id"], "x": s["x"], "y": s["y"], "yours": s["on"] == player.id} for s in it.storms if sight is None or (s["x"], s["y"]) in sight or s["on"] == player.id],
            "hurts": [
                {"id": hurt["id"], "on": hurt["on"], "kind": hurt["kind"]}
                for hurt in it.hurts
                if hurt["on"] in self.players and self.can_see(player, self.players[hurt["on"]])
            ],
            "breath": dict(it.breath) if it.breath and seen else None,
            # Whom it is aimed at, and once it lands, whether they blocked it
            "attack": {
                **it.attack,
                "on": [{"id": n, "blocked": b} for n, b in it.attack["on"].items() if n in self.players and self.can_see(player, self.players[n])],
            }
            if it.attack and seen
            else None,
            "hits": [{"id": hit["id"], "amount": hit["amount"], "by": hit["by"] if hit["by"] in self.players and self.can_see(player, self.players[hit["by"]]) else None} for hit in it.hits] if seen else [],
        }

    def _summary(self):
        """How everyone's game went. Only for when it is over, as it gives roles away."""
        race = (self.arena or self.crypts).summary() if self.arena or self.crypts else {}
        names = ("tiles", "wasted", "kills", "repairs", "reports", "votes", "rightVotes", "events", "boss", "clues")
        return {
            "seconds": round(self.play_ticks * TICK_SECONDS),
            "boss": self.boss_kind if self.boss_came else None,
            "hunt": self.hunt is not None,
            "players": [
                {"id": p.id, "done": p.parts_done.total(), "parts": PARTS_EACH, **{name: p.stats[name] for name in names}, **race.get(p.id, {})}
                for p in self.players.values()
                if not p.watching
            ],
        }

    def _sight_rows(self, player):
        """The tiles around the player as rows of 1 (seen) and 0."""
        sight = self.sight(player)
        reach = max(max(abs(x - player.x), abs(y - player.y)) for x, y in sight)
        around = range(-reach, reach + 1)
        return [
            "".join("1" if (player.x + dx, player.y + dy) in sight else "0" for dx in around)
            for dy in around
        ]


class Lobbies:
    """Every open lobby, by code."""

    KEEP_EMPTY_TICKS = 100  # A minute, so a refresh does not close the lobby.
    MAX_LOBBIES = 200

    def __init__(self, game_map):
        self.map = game_map
        self.by_code = {}

    def create(self):
        if len(self.by_code) >= self.MAX_LOBBIES:
            raise GameError("Too many lobbies are open. Try again soon.")
        while True:
            code = "".join(random.choices(CODE_LETTERS, k=CODE_LENGTH))
            if code not in self.by_code:
                break
        lobby = self.by_code[code] = Lobby(code, self.map)
        return lobby

    def find(self, code):
        lobby = self.by_code.get(code.strip().upper()) if isinstance(code, str) else None
        if lobby is None:
            raise GameError("No lobby has that code.")
        return lobby

    def tick(self):
        for lobby in list(self.by_code.values()):
            try:
                lobby.tick()
            except Exception:  # One broken lobby must not stop the clock for the others.
                logging.exception("Lobby %s failed to tick", lobby.code)
            if lobby.empty_ticks >= self.KEEP_EMPTY_TICKS:
                del self.by_code[lobby.code]
