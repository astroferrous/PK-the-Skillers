"""The Barrows: a race to the chest in the middle of the tunnels.

Everyone is for themselves. You dig into the mound of each brother, wake him by
searching his sarcophagus, and beat him. One of the six is not in his crypt:
there is a hidden tunnel there instead, which opens once the other five are
beaten. It leads to a maze, where some doors are locked, with the chest in the
middle of it. The last brother comes for you when you touch the chest. Beat him
and open it before anyone else does, and you have won.

The brothers and the way in are your own, as in the real thing: following
someone else does not tell you where yours is. The maze is the same for all.
"""

import random
from dataclasses import dataclass, field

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
    hits: list = field(default_factory=list)  # The latest on either of the two
    deaths: int = 0


class Race:
    def __init__(self, lobby):
        self.lobby = lobby
        self.map = lobby.map
        self.place = lobby.map.barrows
        self.runners = {}
        self.locked = frozenset()  # Tiles of the doors that do not open this time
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
        return []

    def do(self, player, action):
        """One of those things, if they are where they can."""
        if action not in [what for what, _, _ in self.near(player)]:
            return
        if action == "dig":
            self.send(player, self.place["brothers"][self.mound(player.tile)]["land"])
        elif action == "climb":
            self.send(player, self.place["brothers"][self.crypt(player)]["mound"])
        elif action == "search":
            self.search(player)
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

    def wake(self, player, key, tile):
        """He comes for them, and they turn to face him."""
        self.lobby._stand_still(player)
        runner = self.runners[player.id]
        runner.foe, runner.hits, runner.hardest = Foe(key, tuple(tile)), [], HARDEST
        player.swing_wait = SWING
        player.fighting = True

    def tell(self, player, text):
        player.inbox.append({"name": None, "text": text, "ghost": False})

    # ----- Every tick -----

    def tick(self):
        for player in list(self.lobby.players.values()):
            runner = self.runners.get(player.id)
            if not runner or not player.alive:
                continue
            self.look(player, runner)
            runner.hits = [hit for hit in runner.hits if self.lobby.tick_count - hit["at"] < SHOWN]
            if runner.foe:
                self.fight(player, runner)
            elif self.lobby.tick_count % MEND == 0:
                runner.health = min(FULL, runner.health + 1)

    def look(self, player, runner):
        """Remember the locked doors they can see, and go another way if one is on theirs."""
        if not runner.inside:
            return
        new = (self.locked - runner.known) & self.lobby.sight(player)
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
            path = self.map.find_path(foe.tile, player.tile, runner.known)[:-1]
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

    def beat(self, player, runner):
        key = runner.foe.key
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
