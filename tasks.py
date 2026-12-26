"""The tasks adventurers do. Each runs on the server, one step per game tick.

A task has:
  click(choice)  the player picked something in the task window
  tick()         one game tick passes
  finished       True once it is complete
  view()         what the player's window shows. Never include what comes next.
"""

import random
from itertools import combinations, product


class Cooking:
    """Take each fish off the range while it is cooked."""

    FISH = 3
    COOKED_FOR = 4  # Ticks before it burns
    BURNT_FOR = 2  # Ticks before a new raw fish replaces it

    def __init__(self):
        # Spread out, so no two are ready at the same moment.
        waits = random.sample(range(4, 13, 3), self.FISH)
        self.fish = [{"look": "raw", "left": wait} for wait in waits]

    def click(self, choice):
        if type(choice) is int and 0 <= choice < self.FISH and self.fish[choice]["look"] == "cooked":
            self.fish[choice] = {"look": "taken", "left": 0}

    def tick(self):
        for fish in self.fish:
            if fish["look"] == "taken":
                continue
            fish["left"] -= 1
            if fish["left"] > 0:
                continue
            fish["look"], fish["left"] = {
                "raw": ("cooked", self.COOKED_FOR),
                "cooked": ("burnt", self.BURNT_FOR),
                "burnt": ("raw", random.randint(4, 7)),
            }[fish["look"]]

    @property
    def finished(self):
        return all(fish["look"] == "taken" for fish in self.fish)

    def view(self):
        return {"kind": "cooking", "fish": [fish["look"] for fish in self.fish]}


class Mining:
    """Mine the rock with ore in it. The ore moves after each one."""

    ROCKS = 9
    NEEDED = 6
    STAYS_FOR = 5  # Ticks before the ore moves by itself

    def __init__(self):
        self.mined = 0
        self.ore = None  # None for the rest of a tick after mining
        self.last = None
        self._place()

    def _place(self):
        self.ore = random.choice([i for i in range(self.ROCKS) if i != self.last])
        self.last = self.ore
        self.left = self.STAYS_FOR

    def click(self, choice):
        if self.ore is not None and type(choice) is int and choice == self.ore:
            self.mined += 1
            self.ore = None

    def tick(self):
        self.left -= 1
        if self.ore is None or self.left <= 0:
            self._place()

    @property
    def finished(self):
        return self.mined >= self.NEEDED

    def view(self):
        return {"kind": "mining", "ore": self.ore, "mined": self.mined, "needed": self.NEEDED}


class Prayer:
    """Have the right protection prayer on when each attack lands."""

    STYLES = ("melee", "ranged", "magic")
    NEEDED = 4
    WARNING = 4  # Ticks from seeing an attack to it landing

    def __init__(self):
        self.praying = None
        self.blocked = 0
        self.last = None  # "blocked" or "hit"
        self._attack()

    def _attack(self):
        # Never the prayer already on, so there is always something to do.
        self.attack = random.choice([s for s in self.STYLES if s != self.praying])
        self.left = self.WARNING

    def click(self, choice):
        if choice in self.STYLES:
            self.praying = choice

    def tick(self):
        self.left -= 1
        if self.left > 0:
            return
        if self.praying == self.attack:
            self.blocked += 1
            self.last = "blocked"
        else:
            self.last = "hit"
        self._attack()

    @property
    def finished(self):
        return self.blocked >= self.NEEDED

    def view(self):
        return {
            "kind": "prayer",
            "attack": self.attack,
            "left": self.left,
            "praying": self.praying,
            "last": self.last,
            "blocked": self.blocked,
            "needed": self.NEEDED,
        }


class Fishing:
    """Pick the right tool for each fish. A wrong one scares it away."""

    FISH = {
        "shrimps": "net",
        "anchovies": "net",
        "lobster": "pot",
        "tuna": "harpoon",
        "swordfish": "harpoon",
        "shark": "harpoon",
    }
    TOOLS = ("net", "pot", "harpoon")
    NEEDED = 5
    TAKES = 3  # Ticks to catch a fish, or for the next one to come

    def __init__(self):
        self.caught = 0
        self.fish = None
        self._next_fish()

    def _next_fish(self):
        # By tool first, so every tool comes up as often.
        tool = random.choice(self.TOOLS)
        self.fish = random.choice([f for f, t in self.FISH.items() if t == tool and f != self.fish] or ["shrimps"])
        self.using = None
        self.left = 0

    def click(self, choice):
        if self.using is None and choice in self.TOOLS:
            self.using = choice
            self.left = self.TAKES

    def tick(self):
        if self.using is None:
            return
        self.left -= 1
        if self.left <= 0:
            self.caught += self.using == self.FISH[self.fish]
            self._next_fish()

    @property
    def finished(self):
        return self.caught >= self.NEEDED

    def view(self):
        return {
            "kind": "fishing",
            "fish": self.fish,
            "using": self.using,
            # Only told once they have picked.
            "right": self.FISH[self.fish] if self.using else None,
            "caught": self.caught,
            "needed": self.NEEDED,
        }


class Agility:
    """Jump along the stones, but only while the next one is above water."""

    NEEDED = 5

    def __init__(self):
        self.jumped = 0
        self.last = None  # "jumped" or "fell"
        self.moved = False  # One jump a tick
        self._next_stone()

    def _next_stone(self):
        self.stone, self.left = "sunk", random.randint(1, 3)

    def click(self, choice):
        if choice != "jump" or self.moved:
            return
        self.moved = True
        if self.stone == "sunk":
            self.last = "fell"
            self.jumped = max(0, self.jumped - 1)
        else:
            self.last = "jumped"
            self.jumped += 1
        self._next_stone()

    def tick(self):
        self.moved = False
        self.left -= 1
        if self.left <= 0:
            self.stone, self.left = {
                "sunk": ("up", 3),
                "up": ("sinking", 1),  # Still safe, but only just
                "sinking": ("sunk", 2),
            }[self.stone]

    @property
    def finished(self):
        return self.jumped >= self.NEEDED

    def view(self):
        return {
            "kind": "agility",
            "stone": self.stone,
            "last": self.last,
            "jumped": self.jumped,
            "needed": self.NEEDED,
        }


class Woodcutting:
    """Chop the tree, but not while the ent in it is awake."""

    NEEDED = 6

    def __init__(self):
        self.chopped = 0
        self.last = None  # "chopped" or "broke"
        self.moved = False  # One chop a tick
        self.tree, self.left = "still", random.randint(2, 4)

    def click(self, choice):
        if choice != "chop" or self.moved:
            return
        self.moved = True
        if self.tree == "ent":
            self.last = "broke"
            self.chopped = max(0, self.chopped - 2)
        else:
            self.last = "chopped"
            self.chopped += 1

    def tick(self):
        self.moved = False
        self.left -= 1
        if self.left <= 0:
            self.tree, self.left = {
                "still": ("stirring", 1),  # Still safe, but only just
                "stirring": ("ent", 2),
                "ent": ("still", random.randint(2, 4)),
            }[self.tree]

    @property
    def finished(self):
        return self.chopped >= self.NEEDED

    def view(self):
        return {
            "kind": "woodcutting",
            "tree": self.tree,
            "last": self.last,
            "chopped": self.chopped,
            "needed": self.NEEDED,
        }


class Firemaking:
    """See what is wrong with the brazier, and do the right thing about it."""

    CURES = {"empty": "feed", "out": "light", "broken": "fix"}
    NEEDED = 5

    def __init__(self):
        self.done = 0
        self.last = None  # "right" or "wrong"
        self.wait = 0
        self.problem = random.choice(list(self.CURES))

    def click(self, choice):
        if self.wait or choice not in self.CURES.values():
            return
        if choice == self.CURES[self.problem]:
            self.done += 1
            self.last, self.wait = "right", 2
        else:
            self.last, self.wait = "wrong", 3

    def tick(self):
        if self.wait:
            self.wait -= 1
            if not self.wait and self.last == "right":
                self.problem = random.choice([p for p in self.CURES if p != self.problem])

    @property
    def finished(self):
        return self.done >= self.NEEDED

    def view(self):
        return {
            "kind": "firemaking",
            "problem": self.problem,
            "busy": self.wait > 0,
            "last": self.last,
            "done": self.done,
            "needed": self.NEEDED,
        }


class Smithing:
    """Hammer the metal while it is hot, and heat it again as it cools."""

    HOT = 3  # Needed to hammer
    MAX = 6  # Any hotter and it melts
    NEEDED = 6

    def __init__(self):
        self.heat = 0
        self.hits = 0
        self.last = None  # "hit", "cold" or "melted"
        self.moved = False

    def click(self, choice):
        if self.moved or choice not in ("heat", "hammer"):
            return
        self.moved = True
        self.last = None
        if choice == "heat":
            self.heat += 2
            if self.heat > self.MAX:
                self.heat = self.HOT
                self.hits = max(0, self.hits - 1)
                self.last = "melted"
        elif self.heat >= self.HOT:
            self.hits += 1
            self.heat -= 1
            self.last = "hit"
        else:
            self.last = "cold"

    def tick(self):
        self.moved = False

    @property
    def finished(self):
        return self.hits >= self.NEEDED

    def view(self):
        return {
            "kind": "smithing",
            "heat": self.heat,
            "hot": self.HOT,
            "max": self.MAX,
            "last": self.last,
            "hits": self.hits,
            "needed": self.NEEDED,
        }


class Herbs:
    """Find the one herb you were asked for."""

    KINDS = ("guam", "tarromin", "harralander", "ranarr")
    PLANTS = 9
    NEEDED = 5

    def __init__(self):
        self.picked = 0
        self.last = None  # "right" or "wrong"
        self.moved = False
        self.wanted = None
        self._grow()

    def _grow(self):
        self.wanted = random.choice([k for k in self.KINDS if k != self.wanted])
        others = [k for k in self.KINDS if k != self.wanted]
        self.plants = [random.choice(others) for _ in range(self.PLANTS)]
        self.plants[random.randrange(self.PLANTS)] = self.wanted

    def click(self, choice):
        if self.moved or type(choice) is not int or not 0 <= choice < self.PLANTS:
            return
        self.moved = True
        if self.plants[choice] == self.wanted:
            self.picked += 1
            self.last = "right"
        else:
            self.last = "wrong"

    def tick(self):
        if self.moved:
            self.moved = False
            self._grow()

    @property
    def finished(self):
        return self.picked >= self.NEEDED

    def view(self):
        return {
            "kind": "herbs",
            "wanted": self.wanted,
            "plants": list(self.plants),
            "last": self.last,
            "picked": self.picked,
            "needed": self.NEEDED,
        }


class Batches:
    """For activities that make a few things, one after another.

    A finished one stays in view for a tick, so the last right pick can be seen.
    Whoever starts one from next_batch calls batch_done when it is complete.
    """

    showing = 0  # Ticks left of that. Clicks do nothing meanwhile.

    def batch_done(self):
        self.showing = 2

    def tick(self):
        if self.showing:
            self.showing -= 1
            if not self.showing and not self.finished:
                self.next_batch()


class Potion(Batches):
    """Add the ingredients in the order the recipe gives them."""

    RECIPES = {
        "attack potion": ("water", "guam", "eye of newt"),
        "strength potion": ("water", "tarromin", "limpwurt root"),
        "restore potion": ("water", "harralander", "red spiders' eggs"),
        "prayer potion": ("water", "ranarr", "snape grass"),
    }
    NEEDED = 2

    def __init__(self):
        self.made = 0
        self.last = None  # "right", "made" or "spoiled"
        self.moved = False
        self.potion = None
        self.next_batch()

    def next_batch(self):
        self.potion = random.choice([p for p in self.RECIPES if p != self.potion])
        self.recipe = self.RECIPES[self.potion]
        self.added = 0
        others = sorted({i for r in self.RECIPES.values() for i in r} - set(self.recipe))
        self.shelf = [*self.recipe, *random.sample(others, 3)]
        random.shuffle(self.shelf)

    def click(self, choice):
        if self.moved or self.showing or not isinstance(choice, str) or choice not in self.shelf:
            return
        self.moved = True
        if choice != self.recipe[self.added]:
            self.added = 0
            self.last = "spoiled"
            return
        self.added += 1
        self.last = "right"
        if self.added == len(self.recipe):
            self.made += 1
            self.last = "made"
            self.batch_done()

    def tick(self):
        super().tick()
        self.moved = False

    @property
    def finished(self):
        return self.made >= self.NEEDED

    def view(self):
        return {
            "kind": "potion",
            "potion": self.potion,
            "recipe": list(self.recipe),
            "added": self.added,
            "shelf": list(self.shelf),
            "last": self.last,
            "made": self.made,
            "needed": self.NEEDED,
        }


class Drill:
    """What the newer activities have in common.

    good and bad count the right and wrong moves, so the page knows what to
    play a sound for.
    """

    kind = None
    NEEDED = 5

    def __init__(self):
        self.done = self.good = self.bad = 0
        self.last = None  # "right" or "wrong"
        self.setup()

    def right(self):
        self.good += 1
        self.last = "right"

    def wrong(self):
        self.bad += 1
        self.last = "wrong"

    def tick(self):
        pass

    @property
    def finished(self):
        return self.done >= self.NEEDED

    def view(self):
        return {
            "kind": self.kind,
            "done": self.done,
            "needed": self.NEEDED,
            "good": self.good,
            "bad": self.bad,
            "last": self.last,
            **self.shown(),
        }


def is_index(choice, count):
    return type(choice) is int and 0 <= choice < count


class Attack(Drill):
    """Strike wherever the dummy's guard leaves open."""

    kind = "attack"
    PLACES = ("head", "body", "legs")
    NEEDED = 6
    STAYS_FOR = 3  # Ticks before the guard moves by itself

    def setup(self):
        self.open = None
        self._guard()

    def _guard(self):
        self.open = random.choice([p for p in self.PLACES if p != self.open])
        self.left = self.STAYS_FOR
        self.moved = False  # One strike a tick

    def click(self, choice):
        if self.moved or choice not in self.PLACES:
            return
        self.moved = True
        if choice == self.open:
            self.done += 1
            self.right()
        else:
            self.wrong()

    def tick(self):
        self.left -= 1
        if self.moved or self.left <= 0:
            self._guard()

    def shown(self):
        return {"open": self.open}


class Strength(Drill):
    """Let go when the power is at its highest."""

    kind = "strength"
    POWER = (1, 2, 3, 4, 5, 5, 4, 3, 2)  # Up and down again, a step a tick
    FULL = 5
    NEEDED = 3

    def setup(self):
        self.step = 0

    @property
    def power(self):
        return self.POWER[self.step]

    def click(self, choice):
        if choice != "smash" or self.step == 0:
            return
        if self.power == self.FULL:
            self.done += 1
            self.right()
        else:
            self.wrong()
        self.step = 0

    def tick(self):
        self.step = (self.step + 1) % len(self.POWER)

    def shown(self):
        return {"power": self.power, "full": self.FULL}


class Defence(Drill):
    """Watch the knight's moves, then block them in the same order."""

    kind = "defence"
    SIDES = ("left", "above", "right")
    LENGTHS = (3, 4)
    READY = 3  # Ticks to get ready before the first blow
    NEEDED = len(LENGTHS)

    def setup(self):
        self._round()

    def _round(self):
        self.moves = [random.choice(self.SIDES) for _ in range(self.LENGTHS[self.done])]
        self._watch()

    def _watch(self):
        self.clock = 1 - self.READY  # Each move shows for a tick, with a gap after it
        self.blocked = 0

    @property
    def watching(self):
        return self.clock < 2 * len(self.moves) + 1

    def click(self, choice):
        if self.watching or choice not in self.SIDES:
            return
        if choice != self.moves[self.blocked]:
            self.wrong()
            self._watch()
            return
        self.right()
        self.blocked += 1
        if self.blocked == len(self.moves):
            self.done += 1
            if not self.finished:
                self._round()

    def tick(self):
        if self.watching:
            self.clock += 1

    def shown(self):
        # A move is only told while the knight is making it.
        started = self.watching and self.clock > 0
        move = self.moves[self.clock // 2] if started and self.clock % 2 else None
        # Which blow it is, counting from 1
        blow = (self.clock + 1) // 2 if started else 0
        return {"watching": self.watching, "move": move, "blow": blow, "blocked": self.blocked, "length": len(self.moves)}


class Hitpoints(Drill):
    """Feed each patient exactly what they are missing."""

    kind = "hitpoints"
    HEALS = {"shrimps": 3, "trout": 7, "lobster": 12, "shark": 20}
    HEALTH = 60
    NEEDED = 3

    def setup(self):
        self.start = None
        self._patient()

    def _patient(self):
        meals = [a + b for a, b in combinations(self.HEALS.values(), 2)] + [2 * h for h in self.HEALS.values()]
        self.start = random.choice([m for m in meals if m != self.start])
        self.missing = self.start

    def click(self, choice):
        if not isinstance(choice, str) or choice not in self.HEALS:
            return
        self.missing -= self.HEALS[choice]
        if self.missing == 0:
            self.done += 1
            self.right()
            self._patient()
        elif self.missing < min(self.HEALS.values()):  # Too much, or nothing small enough is left
            self.missing = self.start
            self.wrong()
        else:
            self.right()

    def shown(self):
        return {"missing": self.missing, "health": self.HEALTH, "foods": self.HEALS}


class Ranged(Drill):
    """Aim so that the wind carries the arrow onto the target."""

    kind = "ranged"
    WIDTH = 7
    NEEDED = 5

    def setup(self):
        self.landed = None
        self.target = None
        self._target()

    def _target(self):
        self.wind = random.choice([-2, -1, 1, 2])
        spots = [t for t in range(self.WIDTH) if 0 <= t - self.wind < self.WIDTH and t != self.target]
        self.target = random.choice(spots)

    def click(self, choice):
        if self.landed is not None or not is_index(choice, self.WIDTH):
            return
        self.landed = choice + self.wind
        self.right() if self.landed == self.target else self.wrong()
        self.wait = 1

    def tick(self):
        if self.landed is None:
            return
        if self.wait:  # Time to see where it went
            self.wait -= 1
            return
        self.landed = None
        if self.last == "right":
            self.done += 1
            self._target()

    def shown(self):
        return {"target": self.target, "wind": self.wind, "landed": self.landed, "width": self.WIDTH}


class Magic(Batches, Drill):
    """Put in as many of each rune as the spell takes."""

    kind = "magic"
    RUNES = ("air", "water", "earth", "fire", "nature", "law")
    SPELLS = {
        "Varrock teleport": {"air": 3, "fire": 1, "law": 1},
        "Lumbridge teleport": {"air": 3, "earth": 1, "law": 1},
        "Falador teleport": {"air": 3, "water": 1, "law": 1},
        "Camelot teleport": {"air": 5, "law": 1},
        "Low alchemy": {"fire": 3, "nature": 1},
        "High alchemy": {"fire": 5, "nature": 1},
    }
    NEEDED = 2

    def setup(self):
        self.spell = None
        self.next_batch()

    def next_batch(self):
        self.spell = random.choice([s for s in self.SPELLS if s != self.spell])
        self.cast = {rune: 0 for rune in self.SPELLS[self.spell]}

    def click(self, choice):
        if self.showing or choice not in self.RUNES:
            return
        cost = self.SPELLS[self.spell]
        if self.cast.get(choice, 0) >= cost.get(choice, 0):
            self.wrong()
            self.cast = dict.fromkeys(cost, 0)
            return
        self.right()
        self.cast[choice] += 1
        if self.cast == cost:
            self.done += 1
            self.batch_done()

    def shown(self):
        return {"spell": self.spell, "cost": dict(self.SPELLS[self.spell]), "cast": dict(self.cast)}


class Runecraft(Drill):
    """Turn the stones over to find the matching runes."""

    kind = "runecraft"
    RUNES = ("air", "water", "earth", "fire")
    NEEDED = len(RUNES)

    def setup(self):
        self.stones = [*self.RUNES, *self.RUNES]
        random.shuffle(self.stones)
        self.found = set()
        self.up = []

    def click(self, choice):
        if not is_index(choice, len(self.stones)) or len(self.up) == 2 or choice in self.found or choice in self.up:
            return
        self.up.append(choice)
        if len(self.up) < 2:
            return
        a, b = self.up
        if self.stones[a] == self.stones[b]:
            self.found |= {a, b}
            self.up = []
            self.done += 1
            self.right()
        else:
            self.last = "miss"  # Part of the game, so no telling off
            self.wait = 1

    def tick(self):
        if len(self.up) == 2:
            if self.wait:
                self.wait -= 1
            else:
                self.up = []

    def shown(self):
        seen = self.found | set(self.up)
        return {"stones": [s if i in seen else None for i, s in enumerate(self.stones)], "found": sorted(self.found)}


class Construction(Drill):
    """Pick the plank whose shape fits the hole in the raft."""

    kind = "construction"
    NOTCHES = 4  # How many heights a shape is made of, each 0 to 2
    CHOICES = 4
    NEEDED = 5

    def setup(self):
        self.wait = 0
        self._hole()

    def _hole(self):
        shapes = [s for s in product(range(3), repeat=self.NOTCHES) if len(set(s)) > 1]
        self.hole = random.choice(shapes)
        # The others are one notch out, so they take a proper look.
        near = [s for s in shapes if sum(a != b for a, b in zip(s, self.hole)) == 1]
        self.planks = [self.hole, *random.sample(near, self.CHOICES - 1)]
        random.shuffle(self.planks)

    def click(self, choice):
        if self.wait or not is_index(choice, self.CHOICES):
            return
        if self.planks[choice] == self.hole:
            self.done += 1
            self.right()
            self._hole()
            self.wait = 1
        else:
            self.wrong()
            self.wait = 2

    def tick(self):
        self.wait = max(0, self.wait - 1)

    def shown(self):
        return {"hole": list(self.hole), "planks": [list(p) for p in self.planks], "busy": self.wait > 0}


class Thieving(Drill):
    """Find the way each pin turns. A wrong one drops them all."""

    kind = "thieving"
    WAYS = ("left", "up", "right")
    NEEDED = 4

    def setup(self):
        self.pins = [random.choice(self.WAYS) for _ in range(self.NEEDED)]
        self.moved = False  # One try a tick

    def click(self, choice):
        if self.moved or choice not in self.WAYS:
            return
        self.moved = True
        if choice == self.pins[self.done]:
            self.done += 1
            self.right()
        else:
            self.done = 0
            self.wrong()

    def tick(self):
        self.moved = False

    def shown(self):
        return {"set": self.pins[: self.done]}


class Crafting(Batches, Drill):
    """Stitch the same pattern as the picture."""

    kind = "crafting"
    CELLS = 9
    STITCHES = 5
    NEEDED = 2

    def setup(self):
        self.pattern = None
        self.next_batch()

    def next_batch(self):
        old = self.pattern
        while self.pattern == old:
            self.pattern = set(random.sample(range(self.CELLS), self.STITCHES))
        self.sewn = set()

    def click(self, choice):
        if self.showing or not is_index(choice, self.CELLS):
            return
        if choice not in self.pattern:
            self.wrong()
        elif choice not in self.sewn:
            self.right()
            self.sewn.add(choice)
            if self.sewn == self.pattern:
                self.done += 1
                self.batch_done()

    def shown(self):
        return {"pattern": sorted(self.pattern), "sewn": sorted(self.sewn)}


class Fletching(Batches, Drill):
    """Fletch the arrows from the shortest to the longest."""

    kind = "fletching"
    ARROWS = 5
    NEEDED = 2

    def setup(self):
        self.next_batch()

    def next_batch(self):
        self.lengths = random.sample(range(1, 9), self.ARROWS)
        self.used = []

    def click(self, choice):
        if self.showing or not is_index(choice, self.ARROWS) or choice in self.used:
            return
        if self.lengths[choice] != min(n for i, n in enumerate(self.lengths) if i not in self.used):
            self.used = []
            self.wrong()
            return
        self.right()
        self.used.append(choice)
        if len(self.used) == self.ARROWS:
            self.done += 1
            self.batch_done()

    def shown(self):
        return {"lengths": list(self.lengths), "used": list(self.used)}


class Slayer(Drill):
    """Bring the right thing for each monster."""

    kind = "slayer"
    MONSTERS = {
        "gargoyle": "rock hammer",
        "rockslug": "bag of salt",
        "desert lizard": "ice cooler",
        "banshee": "earmuffs",
        "basilisk": "mirror shield",
        "dust devil": "facemask",
    }
    NEEDED = 5

    def setup(self):
        self.monster = None
        self._next_monster()

    def _next_monster(self):
        self.monster = random.choice([m for m in self.MONSTERS if m != self.monster])
        self.using = None
        self.left = 0

    def click(self, choice):
        if self.using or not isinstance(choice, str) or choice not in self.MONSTERS.values():
            return
        self.using = choice
        if choice == self.MONSTERS[self.monster]:
            self.right()
            self.left = 2
        else:
            self.wrong()
            self.left = 4  # Longer, to read what it should have been

    def tick(self):
        if not self.using:
            return
        self.left -= 1
        if self.left <= 0:
            self.done += self.last == "right"
            self._next_monster()

    def shown(self):
        return {
            "monster": self.monster,
            "using": self.using,
            # Only told once they have picked.
            "right": self.MONSTERS[self.monster] if self.using else None,
        }


class Hunter(Drill):
    """Keep an eye on the bush the chinchompa hid in, then trap it."""

    kind = "hunter"
    BUSHES = 3
    SWAPS = 4
    NEEDED = 2

    def setup(self):
        self._hide()

    def _hide(self):
        self.at = random.randrange(self.BUSHES)
        self.stage = "look"  # Then "swap" and "pick", and "show" once picked
        self.left = 2
        self.swaps = 0
        self.swap = None
        self.picked = None

    def click(self, choice):
        if self.stage != "pick" or not is_index(choice, self.BUSHES):
            return
        self.picked = choice
        self.right() if choice == self.at else self.wrong()
        self.stage, self.left = "show", 2

    def tick(self):
        if self.stage == "pick":
            return
        self.left -= 1
        if self.left > 0:
            return
        if self.stage == "show":
            self.done += self.last == "right"
            self._hide()
        elif self.swaps == self.SWAPS:
            self.stage, self.swap = "pick", None
        else:
            self.stage, self.left = "swap", 1
            self.swaps += 1
            a, b = self.swap = random.sample(range(self.BUSHES), 2)
            self.at = {a: b, b: a}.get(self.at, self.at)

    def shown(self):
        return {
            "stage": self.stage,
            "swap": self.swap,
            "swaps": self.swaps,
            "at": self.at if self.stage in ("look", "show") else None,
            "picked": self.picked,
        }


class Sailing(Drill):
    """Steer between the rocks."""

    kind = "sailing"
    LANES = 3
    AHEAD = 5  # Rows of sea you can see
    NEEDED = 5  # Rows of rocks to get past

    def setup(self):
        self.lane = 1
        self.count = 0
        self.sea = []
        while len(self.sea) < self.AHEAD:
            self._add_row()

    def _add_row(self):
        """Rocks every third row, so there is time to cross the whole way."""
        self.count += 1
        rocks = []
        if self.count % 3 == 0:
            rocks = sorted(random.sample(range(self.LANES), self.LANES - 1))
        self.sea.append(rocks)

    def click(self, choice):
        if choice == "left":
            self.lane = max(0, self.lane - 1)
        elif choice == "right":
            self.lane = min(self.LANES - 1, self.lane + 1)

    def tick(self):
        rocks = self.sea.pop(0)
        self._add_row()
        if self.lane in rocks:
            self.done = max(0, self.done - 1)
            self.wrong()
        elif rocks:
            self.done += 1
            self.right()

    def shown(self):
        return {"lane": self.lane, "lanes": self.LANES, "sea": [list(r) for r in self.sea]}


# Every activity, and the map object it is at. There is one for each skill.
ACTIVITIES = {
    "cooking": {"object": "R", "make": Cooking},
    "mining": {"object": "O", "make": Mining},
    "prayer": {"object": "A", "make": Prayer},
    "fishing": {"object": "F", "make": Fishing},
    "agility": {"object": "L", "make": Agility},
    "woodcutting": {"object": "W", "make": Woodcutting},
    "firemaking": {"object": "Z", "make": Firemaking},
    "smithing": {"object": "V", "make": Smithing},
    "herbs": {"object": "H", "make": Herbs},
    "potion": {"object": "M", "make": Potion},
    "attack": {"object": "D", "make": Attack},
    "strength": {"object": "S", "make": Strength},
    "defence": {"object": "K", "make": Defence},
    "hitpoints": {"object": "+", "make": Hitpoints},
    "ranged": {"object": "I", "make": Ranged},
    "magic": {"object": "Y", "make": Magic},
    "runecraft": {"object": "U", "make": Runecraft},
    "construction": {"object": "J", "make": Construction},
    "thieving": {"object": "i", "make": Thieving},
    "crafting": {"object": "c", "make": Crafting},
    "fletching": {"object": "E", "make": Fletching},
    "slayer": {"object": "X", "make": Slayer},
    "hunter": {"object": "j", "make": Hunter},
    "sailing": {"object": "N", "make": Sailing},
}

# The tasks on players' lists, as activities to do in order. Each activity
# belongs to one task only.
SIMPLE = {kind: [kind] for kind in ("prayer", "agility", "defence", "hitpoints", "thieving", "slayer")}
MULTI = {
    "brazier": ["woodcutting", "firemaking"],
    "supper": ["fishing", "cooking"],
    "sword": ["mining", "smithing"],
    "brew": ["herbs", "potion"],
    "guild": ["strength", "attack"],
    "arrows": ["fletching", "ranged"],
    "spells": ["runecraft", "magic"],
    "cape": ["hunter", "crafting"],
    "raft": ["construction", "sailing"],
}
TASKS = SIMPLE | MULTI
TASK_OF = {activity: task for task, parts in TASKS.items() for activity in parts}
PARTS_EACH = 5  # One simple task and two multi-part ones


def deal_lists(count):
    """A different list of tasks for each player.

    Dealt round in turn like cards, so that a game covers as many of the
    skills as it can. No two of a full lobby's ten lists are the same.
    """
    simple = random.sample(list(SIMPLE), len(SIMPLE))
    multi = random.sample(list(MULTI), len(MULTI))
    return [
        [simple[i % len(simple)], multi[2 * i % len(multi)], multi[(2 * i + 1) % len(multi)]] for i in range(count)
    ]
