"""The Barrows, which has two games: a race to the chest in the middle of the
tunnels, and one with PKers, for which see Hunt.

In the race, everyone is for themselves. You dig into the mound of each brother, wake him by
searching his sarcophagus, and beat him. One of the six is not in his crypt:
there is a hidden tunnel there instead, which opens once the other five are
beaten. It leads to a maze, where some doors are locked and some have a puzzle
to solve, with the chest in the
middle of it. The last brother comes for you when you touch the chest. Beat him
and open it before anyone else does, and you have won.

The brothers and the way in are your own, as in the real thing: following
someone else does not tell you where yours is. The maze is the same for all.
"""

import random
from dataclasses import dataclass, field

import progress
from doors import Puzzle

FULL = 99  # Hitpoints of a player
MEND = 3  # Ticks to get one back, out of a fight
SWING = 4  # Ticks between two of your blows
HARDEST = 20  # The most one can do
WEAKEST = 8  # and the least that Ahrim can bring that down to
HEALTH = 60  # Hitpoints of a brother
FIRST = 4  # Ticks he takes to get to his feet
SHOWN = 3  # Ticks a hit is sent for
DRAINED = 20  # Run energy that Torag knocks out of you
PIERCES = 0.25  # How often Verac hits through prayer
STYLES = ("magic", "ranged", "melee")

# style: the prayer that blocks it. hit: the most he can do. every: ticks
# between two attacks. reach: how far away he can do it from.
BROTHERS = {
    "Ahrim": {"name": "Ahrim the Blighted", "style": "magic", "hit": 20, "every": 5, "reach": 7},
    "Dharok": {"name": "Dharok the Wretched", "style": "melee", "hit": 20, "every": 7, "reach": 1},
    "Guthan": {"name": "Guthan the Infested", "style": "melee", "hit": 18, "every": 5, "reach": 1},
    "Karil": {"name": "Karil the Tainted", "style": "ranged", "hit": 15, "every": 4, "reach": 7},
    "Torag": {"name": "Torag the Corrupted", "style": "melee", "hit": 18, "every": 5, "reach": 1},
    "Verac": {"name": "Verac the Defiled", "style": "melee", "hit": 18, "every": 5, "reach": 1},
}


def apart(a, b):
    return max(abs(a[0] - b[0]), abs(a[1] - b[1]))


@dataclass
class Foe:
    """A brother who has come for someone. Nobody else can fight him."""

    key: str
    tile: tuple
    health: int = HEALTH
    wait: int = FIRST
    steps: list = field(default_factory=list)
    struck: int = -99  # The tick of his last attack
    kind: str = "own"  # Or "restless", sent by a PKer, or "guard", of the chest. Only in a hunt


@dataclass
class Runner:
    """How one player's race is going."""

    tunnel: str  # Whose mound hides their way in, which they do not know yet
    found: bool = False
    inside: bool = False  # Down in the tunnels
    beaten: list = field(default_factory=list)
    health: int = FULL
    hardest: int = HARDEST
    foe: Foe | None = None
    known: set = field(default_factory=set)  # Tiles of the locked doors they have seen
    solved: set = field(default_factory=set)  # Tiles of the doors with a puzzle that are open to them
    noticed: set = field(default_factory=set)  # and of those they have seen
    puzzle: Puzzle | None = None  # The one they are at
    hits: list = field(default_factory=list)  # The latest on either of the two
    deaths: int = 0
    route: list = field(default_factory=list)  # The brothers to beat in a hunt, in order
    guarded: bool = True  # Has yet to beat the one at the chest, in a hunt


class Race:
    hunting = False

    def __init__(self, lobby):
        self.lobby = lobby
        self.map = lobby.map
        self.place = lobby.map.barrows
        self.runners = {}
        self.locked = frozenset()  # Tiles of the doors that do not open this time
        self.puzzles = []  # The doors with one, each as its tiles
        self.entry = tuple(self.place["ring"][0])
        self.hit_id = 0

    def start(self, players):
        self.runners = {p.id: Runner(random.choice(list(BROTHERS))) for p in players}
        self.lock()

    def lock(self):
        """Choose which doors are locked, and which corner the hidden tunnel comes out in.

        One door into the chest room opens, and one round the outside does not,
        so that there is a single way, three to five rooms long.
        """
        ring, doors, inner = (self.place[k] for k in ("ring", "doors", "inner"))
        corner, turn, far = random.choice((0, 2, 4, 6)), random.choice((1, -1)), random.choice((3, 5))
        goal = (corner + turn * far) % 8
        # The other way round has 8 - far doors, and one of them is the locked one.
        other = [(corner - turn * i) % 8 for i in range(8 - far + 1)]
        a, b = random.choice(list(zip(other, other[1:])))
        cut = a if (a + 1) % 8 == b else b
        shut = doors[cut] + [tile for i, door in enumerate(inner) if 2 * i + 1 != goal for tile in door]
        self.entry = tuple(ring[corner])
        self.locked = frozenset(tuple(tile) for tile in shut)
        # A puzzle on the door to the chest and on one along the way there. One
        # the wrong way too, if there is room, so they don't show which is right.
        way = [(corner + i) % 8 if turn > 0 else (corner - i - 1) % 8 for i in range(far)]
        wrong = [(corner - i - 1) % 8 if turn > 0 else (corner + i) % 8 for i in range(8 - far)]
        wrong = wrong[: wrong.index(cut)]
        chosen = [inner[goal // 2], doors[random.choice(way[1:])]] + [doors[i] for i in random.sample(wrong, min(1, len(wrong)))]
        self.puzzles = [tuple(tuple(tile) for tile in door) for door in chosen]

    # ----- Doors with a puzzle -----

    def shut_to(self, player):
        """The doors this player can't walk through at the moment"""
        runner = self.runners.get(player.id)
        solved = runner.solved if runner else ()
        return {*self.locked, *(tile for door in self.puzzles for tile in door if tile not in solved)}

    def puzzle_beside(self, player):
        runner = self.runners.get(player.id)
        if not runner or not runner.inside or runner.foe or not player.alive:
            return None
        return next((d for d in self.puzzles if d[0] not in runner.solved and any(apart(t, player.tile) <= 1 for t in d)), None)

    def answer(self, player, choice):
        """Pick a picture, or with None step back from the door."""
        runner = self.runners.get(player.id)
        if not runner or not runner.puzzle:
            return
        if choice is None:
            runner.puzzle = None
            self.lobby._stand_still(player)
        elif runner.puzzle.pick(choice):
            runner.solved |= set(runner.puzzle.door)
            runner.puzzle = None  # They walk on, if they were going through.

    def mind_door(self, player, runner):
        """Walking into one of these doors brings its puzzle up, and leaving puts it away."""
        door = self.puzzle_beside(player)
        if runner.puzzle and (runner.puzzle.door != door or player.steps):
            runner.puzzle = None
        if runner.puzzle:
            runner.puzzle.wait = max(0, runner.puzzle.wait - 1)
        elif door and player.blocked and player.path and player.path[0] in door:
            runner.puzzle = Puzzle(door)

    # ----- Where people are -----

    def crypt(self, player):
        """Whose crypt they are in, if any"""
        room = self.map.room_at(*player.tile) or ""
        return next((key for key in BROTHERS if room == f"{key}'s crypt"), None)

    def mound(self, tile):
        """Whose mound a tile is on, if any"""
        if self.map.floor[tile[1]][tile[0]] != "j":
            return None
        return min(BROTHERS, key=lambda key: apart(tile, self.place["brothers"][key]["mound"]))

    def near(self, player):
        """What they could do from where they stand, the likeliest first: what, to which tile, and what to call it."""
        if self.lobby.phase not in ("lobby", "play"):
            return []
        runner = self.runners.get(player.id)
        mound, crypt = self.mound(player.tile), self.crypt(player)
        if mound:
            return [("dig", player.tile, f"Dig into {mound}'s mound")]
        beside = lambda spots: next((tuple(s) for s in spots if apart(s, player.tile) <= 1), None)
        if crypt:
            here = self.place["brothers"][crypt]
            found = []
            stairs, coffin = beside([here["stairs"]]), beside(here["coffin"])
            if coffin and runner and not runner.foe and crypt not in runner.beaten:
                ready = crypt == runner.tunnel and runner.found
                found.append(("search", coffin, "Enter the hidden tunnel" if ready else "Search the sarcophagus"))
            if stairs:
                found.append(("climb", stairs, "Climb the stairs"))
            return found
        chest = beside(self.place["chest"])
        if chest and runner and not runner.foe:
            return [("open", chest, "Open the chest")]
        door = self.puzzle_beside(player)
        if door and not runner.puzzle:
            return [("puzzle", min(door, key=lambda tile: apart(tile, player.tile)), "Open the door")]
        return []

    def do(self, player, action):
        """One of those things, if they are where they can."""
        if action not in [what for what, _, _ in self.near(player)]:
            return
        if player.frozen:
            self.tell(player, "A magical force stops you from moving.")
            return
        if action in ("dig", "climb") and self.lobby.teleblock and self.lobby.teleblock in (self.mound(player.tile), self.crypt(player)):
            self.tell(player, "A cave-in blocks the way. Wait for it to clear.")
            return
        if action == "dig":
            self.send(player, self.place["brothers"][self.mound(player.tile)]["land"])
        elif action == "climb":
            self.send(player, self.place["brothers"][self.crypt(player)]["mound"])
        elif action == "search":
            self.search(player)
        elif action == "puzzle":
            self.runners[player.id].puzzle = Puzzle(self.puzzle_beside(player))
        else:
            self.open(player)

    def send(self, player, tile):
        """Put them somewhere else. A brother does not follow, and is well again when they return."""
        self.lobby._stand_still(player)
        player.x, player.y = tile
        player.prayer = None
        runner = self.runners.get(player.id)
        if runner:
            runner.foe, runner.hits, runner.hardest = None, [], HARDEST
            runner.puzzle = None

    def search(self, player):
        runner, key = self.runners[player.id], self.crypt(player)
        if key != runner.tunnel:
            self.wake(player, key, self.place["brothers"][key]["rise"])
            return
        left = len(BROTHERS) - 1 - len(runner.beaten)
        if left:
            runner.found = True
            others = f"{left} brothers" if left > 1 else "brother"
            self.tell(player, f"You've found a hidden tunnel! It will not open until you beat the other {others}.")
            return
        runner.found = runner.inside = True
        self.send(player, self.entry)
        self.tell(player, "You squeeze into the hidden tunnel. The chest is somewhere in the middle.")

    def open(self, player):
        runner = self.runners[player.id]
        if runner.tunnel not in runner.beaten:
            self.wake(player, runner.tunnel, self.place["rise"])
            return
        self.lobby.win_race(player)

    def wake(self, player, key, tile, kind="own"):
        """He comes for them, and they turn to face him."""
        self.lobby._stand_still(player)
        runner = self.runners[player.id]
        runner.foe, runner.hits, runner.hardest = Foe(key, tuple(tile), kind=kind), [], HARDEST
        player.swing_wait = SWING
        player.fighting = True

    def tell(self, player, text):
        player.inbox.append({"name": None, "text": text, "ghost": False})

    # ----- Every tick -----

    def tick(self):
        for player in list(self.lobby.players.values()):
            runner = self.runners.get(player.id)
            if not runner or not (player.alive or self.hunting):  # Ghosts still have a route to finish.
                continue
            self.look(player, runner)
            self.mind_door(player, runner)
            runner.hits = [hit for hit in runner.hits if self.lobby.tick_count - hit["at"] < SHOWN]
            if runner.foe:
                self.fight(player, runner)
            elif self.lobby.tick_count % MEND == 0:
                runner.health = min(FULL, runner.health + 1)

    def look(self, player, runner):
        """Remember the locked doors they can see, and go another way if one is on theirs."""
        if not runner.inside:
            return
        sight = self.lobby.sight(player)
        runner.noticed |= {tile for door in self.puzzles for tile in door} & sight
        new = (self.locked - runner.known) & sight
        if new:
            runner.known |= new
            if any(tuple(tile) in new for tile in player.path):
                player.goal = player.errand[1] if player.errand else player.path[-1]

    def fight(self, player, runner):
        foe, now = runner.foe, self.lobby.tick_count
        foe.steps = []
        player.swing_wait = max(0, player.swing_wait - 1)
        foe.wait -= 1
        gap = apart(foe.tile, player.tile)
        if gap > 1 and foe.wait < FIRST - 1:
            path = self.map.find_path(foe.tile, player.tile, self.shut_to(player))[:-1]
            if path:
                foe.tile = path[0]
                foe.steps = [path[0]]
                gap = apart(foe.tile, player.tile)
        if player.fighting and gap <= 1 and not player.steps and not player.swing_wait:
            blow = min(foe.health, random.randint(0, runner.hardest))
            foe.health -= blow
            player.swing_wait, player.swung = SWING, now
            self.hit(runner, "foe", blow)
            self.face(player, foe.tile)
        if foe.health <= 0:
            self.beat(player, runner)
            return
        him = BROTHERS[foe.key]
        if foe.wait <= 0 and gap <= him["reach"]:
            foe.wait, foe.struck = him["every"], now
            self.strike(player, runner, him)

    @staticmethod
    def face(player, tile):
        dx, dy = tile[0] - player.x, tile[1] - player.y
        if dx or dy:
            player.facing = ((dx > 0) - (dx < 0), 0) if abs(dx) >= abs(dy) else (0, (dy > 0) - (dy < 0))

    def hit(self, runner, on, amount, blocked=False):
        self.hit_id += 1
        runner.hits.append({"id": self.hit_id, "on": on, "amount": amount, "blocked": blocked, "at": self.lobby.tick_count})

    def strike(self, player, runner, him):
        """His attack, which the right prayer blocks, and what else each of them does with it."""
        foe = runner.foe
        blocked = player.prayer == him["style"] and not (foe.key == "Verac" and random.random() < PIERCES)
        most = him["hit"]
        if foe.key == "Dharok":
            most += (HEALTH - foe.health) // 2  # The closer he is to death, the harder he hits.
        blow = 0 if blocked else min(runner.health, random.randint(1, most))
        runner.health -= blow
        self.hit(runner, "you", blow, blocked)
        if not player.steps and not player.path:
            player.fighting = True  # They hit back.
        if runner.health <= 0:
            self.die(player, runner, him)
            return
        if not blow:
            return
        if foe.key == "Guthan":
            foe.health = min(HEALTH, foe.health + blow // 2)
        elif foe.key == "Torag":
            player.energy = max(0, player.energy - DRAINED)
        elif foe.key == "Ahrim":
            runner.hardest = max(WEAKEST, runner.hardest - 4)

    def count(self, player, key):
        """One more for their kill count of this brother, which is kept from game to game and unlocks his gear"""
        stat = f"{key.lower()}Kills"
        self.lobby._achieve(player, stat)
        if not player.bot:
            player.inbox.append({"name": None, "text": f"Your {key} kill count is: {progress.count_of(player.skills, stat)}", "ghost": False})

    def beat(self, player, runner):
        key = runner.foe.key
        self.count(player, key)
        runner.beaten.append(key)
        runner.foe, runner.hardest = None, HARDEST
        player.fighting = False
        player.prayer = None  # The place drains it out of you.
        left = len(BROTHERS) - len(runner.beaten)
        name = BROTHERS[key]["name"]
        if not left:
            self.tell(player, f"{name} is beaten. Open the chest!")
        elif left == 1:
            where = f"Go back to the hidden tunnel in {runner.tunnel}'s crypt." if runner.found else "The one crypt that is left hides the tunnel."
            self.tell(player, f"{name} is beaten, and that makes five. {where}")
        else:
            self.tell(player, f"{name} is beaten. {left} to go.")

    def die(self, player, runner, him):
        """Back to where they came in from, with everything they have done so far."""
        runner.deaths += 1
        crypt = self.crypt(player)
        self.send(player, self.entry if runner.inside else self.place["brothers"][crypt]["mound"])
        runner.health = FULL
        prayer = {"magic": "Magic", "ranged": "Missiles", "melee": "Melee"}[him["style"]]
        self.tell(player, f"Oh dear, you are dead! Pray Protect from {prayer} against {him['name']}.")

    # ----- What each player is told -----

    def view(self, player, sight):
        """sight: the tiles they can see, or None for everything.

        Where the hidden tunnel is stays out of it until they find it, and so
        do the locked doors until they have seen them.
        """
        runner = self.runners.get(player.id)
        playing = self.lobby.phase == "play"
        return {
            "near": [{"action": a, "x": x, "y": y, "label": label} for a, (x, y), label in self.near(player)],
            "standings": [{"id": n, "beaten": len(r.beaten), "inside": r.inside} for n, r in self.runners.items()],
            "you": {
                "health": runner.health,
                "beaten": runner.beaten,
                "found": runner.tunnel if runner.found else None,
                "inside": runner.inside,
                "doors": sorted(runner.known),
                "puzzles": sorted(runner.noticed - runner.solved),
                "puzzle": runner.puzzle.view() if runner.puzzle else None,
                "hits": [{k: hit[k] for k in ("id", "on", "amount", "blocked")} for hit in runner.hits],
            }
            if runner and playing
            else None,
            "foes": [
                {
                    "id": n,
                    "key": r.foe.key,
                    "x": r.foe.tile[0],
                    "y": r.foe.tile[1],
                    "steps": r.foe.steps,
                    "health": -(-100 * r.foe.health // HEALTH),
                    "struck": r.foe.struck == self.lobby.tick_count,
                }
                for n, r in self.runners.items()
                if playing and r.foe and (n == player.id or sight is None or r.foe.tile in sight)
            ],
        }

    def summary(self):
        return {n: {"beaten": len(r.beaten), "deaths": r.deaths} for n, r in self.runners.items()}


ROUTE = 4  # Brothers on each route


def deal_routes(count):
    """A route each, of different brothers, which between them visit every crypt as evenly as can be."""
    routes, pool = [], []
    for _ in range(count):
        route = []
        while len(route) < ROUTE:
            if not set(pool) - set(route):
                pool += random.sample(list(BROTHERS), len(BROTHERS))
            key = next(k for k in pool if k not in route)
            pool.remove(key)
            route.append(key)
        random.shuffle(route)
        routes.append(route)
    return routes


class Hunt(Race):
    """The Barrows with PKers among the players.

    Everyone has a route of brothers to beat, in order. Once every skiller has
    finished theirs, the hidden tunnel opens for all, and the skillers win when
    one of them opens the chest. PKers get a route of their own to pretend
    with, which counts for nothing. Roles, kills and meetings are in game.py.
    """

    hunting = True

    def __init__(self, lobby):
        super().__init__(lobby)
        self.tunnel = None
        self.opened = False

    def start(self, players):
        self.tunnel = random.choice(list(BROTHERS))
        self.opened = False
        self.runners = {p.id: Runner(self.tunnel, route=route) for p, route in zip(players, deal_routes(len(players)))}
        self.lock()
        solved = set()  # Once anyone has solved a door, it is open to everybody.
        for runner in self.runners.values():
            runner.solved = solved

    def regroup(self):
        """Everyone is back at the camp after a meeting."""
        for runner in self.runners.values():
            runner.foe, runner.hits, runner.hardest = None, [], HARDEST
            runner.inside, runner.puzzle = False, None
            runner.health = FULL

    def progress(self):
        """Brothers the skillers have beaten on their routes, out of how many. The dead count too."""
        theirs = [r for n, r in self.runners.items() if (p := self.lobby.players.get(n)) and not p.imposter]
        return sum(len(r.beaten) for r in theirs), ROUTE * len(theirs)

    def next_on(self, runner):
        return runner.route[len(runner.beaten)] if len(runner.beaten) < len(runner.route) else None

    def below(self, player):
        """Whether they are underground"""
        return self.map.floor[player.y][player.x] in "tu"

    def near(self, player):
        found = [n for n in super().near(player) if n[0] != "search"]
        crypt, runner = self.crypt(player), self.runners.get(player.id)
        if not crypt or not runner or runner.foe or self.lobby.phase != "play":
            return found
        coffin = next((tuple(s) for s in self.place["brothers"][crypt]["coffin"] if apart(s, player.tile) <= 1), None)
        if coffin:
            ready = self.opened and crypt == self.tunnel
            found.insert(0, ("search", coffin, "Enter the hidden tunnel" if ready else "Search the sarcophagus"))
        return found

    def search(self, player):
        runner, key = self.runners[player.id], self.crypt(player)
        due = self.next_on(runner)
        if self.opened and key == self.tunnel:
            runner.inside = True
            self.send(player, self.entry)
            self.tell(player, "You squeeze into the hidden tunnel. The chest is somewhere in the middle.")
        elif self.opened:
            self.tell(player, f"The hidden tunnel is in {self.tunnel}'s crypt.")
        elif due is None:
            self.tell(player, "Your route is finished. The hidden tunnel opens once everyone's is.")
        elif key != due:
            self.tell(player, f"He is not next on your route. Dig into {due}'s mound.")
        else:
            self.wake(player, key, self.place["brothers"][key]["rise"])

    def open(self, player):
        runner = self.runners[player.id]
        if not player.alive:
            self.tell(player, "Ghosts can't open the chest.")
        elif runner.guarded:
            self.wake(player, self.tunnel, self.place["rise"], "guard")
        elif player.imposter:
            self.tell(player, "The chest won't open for a PKer. Stop the skillers from getting to it.")
        else:
            self.lobby.open_chest(player)

    def passage(self, player):
        """The other end of the secret passage beside them"""
        crypt = self.crypt(player)
        if not crypt or apart(self.place["brothers"][crypt]["passage"], player.tile) > 1:
            return None
        other = next(b if a == crypt else a for a, b in self.place["joined"] if crypt in (a, b))
        return tuple(self.place["brothers"][other]["passage"])

    def disturb(self):
        """Send a brother after a skiller, and one after someone else, who can be a PKer.

        If it were only ever skillers, being attacked would prove you are one.
        """
        calm = [p for p in self.lobby._living() if p.id in self.runners and not self.runners[p.id].foe and p.away is None]
        skillers = [p for p in calm if not p.imposter]
        if not skillers:
            return False
        first = random.choice(skillers)
        others = [p for p in calm if p is not first]
        for player in [first, *random.sample(others, min(1, len(others)))]:
            beside = [t for t in self.map.within_steps(player.tile, 1, self.shut_to(player)) if t != player.tile]
            key = random.choice(list(BROTHERS))
            self.wake(player, key, random.choice(beside or [player.tile]), "restless")
            self.tell(player, f"{BROTHERS[key]['name']} has come out of the ground for you!")
        return True

    def tick(self):
        super().tick()
        done, total = self.progress()
        if not self.opened and total and done >= total:
            self.opened = True
            self.lobby._announce(f"Every route is finished! The hidden tunnel is open, in {self.tunnel}'s crypt. Skillers, get to the chest!")

    def beat(self, player, runner):
        foe = runner.foe
        name = BROTHERS[foe.key]["name"]
        runner.foe, runner.hardest = None, HARDEST
        player.fighting = False
        player.prayer = None
        if foe.kind == "restless":
            self.tell(player, f"{name} sinks back into the ground.")
        elif foe.kind == "guard":
            self.count(player, foe.key)
            runner.guarded = False
            self.tell(player, f"{name} is beaten. Open the chest!")
        else:
            self.count(player, foe.key)
            runner.beaten.append(foe.key)
            if not player.alive:  # Their route is their tasks.
                self.lobby._achieve(player, "ghostTasks")
            due = self.next_on(runner)
            self.tell(player, f"{name} is beaten. Next on your route: {due}." if due else f"{name} is beaten, and your route is finished!")

    def die(self, player, runner, him):
        """Only knocked out. Nobody but a PKer can really kill anyone."""
        runner.deaths += 1
        crypt = self.crypt(player)
        if self.map.floor[player.y][player.x] in "tu":
            out = self.place["brothers"][crypt]["mound"] if crypt else self.entry
        else:
            out = self.map.spawns[player.seat]
        self.send(player, out)
        player.frozen = 0
        runner.health = FULL
        prayer = {"magic": "Magic", "ranged": "Missiles", "melee": "Melee"}[him["style"]]
        self.tell(player, f"{him['name']} knocked you out! Pray Protect from {prayer} against him.")

    def view(self, player, sight):
        """How far others are stays out of it, as only skillers' routes fill the bar."""
        lobby, runner = self.lobby, self.runners.get(player.id)
        seen = super().view(player, sight)
        seen["hunt"] = True
        seen["standings"] = []
        if seen["you"]:
            seen["you"] |= {"route": runner.route, "found": self.tunnel if self.opened else None}
        # The living can't see what ghosts are fighting.
        seen["foes"] = [f for f in seen["foes"] if (p := lobby.players.get(f["id"])) and (p is player or p.alive or sight is None)]
        shut = lobby.teleblock
        told = shut and (
            sight is None or player.imposter or self.crypt(player) == shut or tuple(self.place["brothers"][shut]["mound"]) in sight
        )
        seen["caveIn"] = {"key": shut, "seconds": -(-lobby.teleblock_left * 6 // 10)} if told else None
        return seen

    def summary(self):
        return {n: {"done": len(r.beaten), "parts": ROUTE, "knocked": r.deaths} for n, r in self.runners.items()}
