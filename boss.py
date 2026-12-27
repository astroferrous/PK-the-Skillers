"""The bosses. One turns up once a game, for everyone to fight together.

The King Black Dragon never kills anyone. TzTok-Jad does, if he hits someone
twice without the right prayer on, and Zulrah if it hurts them three times.
Everyone is told at once, so that it is never taken for a PKer's doing. PKers can hit a boss as hard as anyone, and get
hit like anyone, or they would be easy to pick out in the crowd around it.
"""

import random

HEALTH_EACH = 45  # For each player everyone thinks is alive when it lands
HEALTH_OFF = 75  # So that a small group has a chance too
STAY = 100  # Ticks it stays for, without meetings
LEAVES = 5  # Ticks it takes to die or to fly off
REACH = 2  # Tiles from it that you can fight from
GIVE_UP = 6  # Tiles from it at which you have stopped fighting
SWING = 4  # Ticks between two blows
HARDEST = 10  # The most one can do
REST = 7  # Ticks between two breaths
WARNING = 3  # Ticks you have to get out of the way
SHOWN = 2  # Ticks a breath can be seen for once it lands
NAMES = {"kbd": "The King Black Dragon", "jad": "TzTok-Jad", "zulrah": "Zulrah"}
STYLES = ("magic", "ranged")  # Jad's attacks, and the prayers against them
WIND_UP = 4  # Ticks from him starting an attack to it landing
JAD_REST = 4  # Ticks between two of them
DEADLY = 2  # Hits off prayer that kill
BREATHS = ["fire", "ice", "shock"]
FROZEN = 5  # Ticks its icy breath holds you for
SHOCKED = 8  # Ticks until you can hit it again


# Zulrah. Its colour says what it does: green spits, blue casts and red lashes out
# with its tail, which no prayer helps against. It dives in between.
FORMS = {"green": "ranged", "blue": "magic", "red": None}
FORM_LASTS = 13  # Ticks above the ground
DIVES = 4  # Ticks below it
SPIT_WIND = 3
SPIT_REST = 3
VENOM = 0.35  # How often it spits venom at the ground along with an attack
CLOUD_LASTS = 9  # Ticks that stays
ZULRAH_STAYS = 125
DROPS = {"zulrah": ("blowpipe", "trident", "serpentine")}  # As in ITEMS in progress.py
DROP_CHANCE = 0.1  # Of each, for each person who hit it
ROAMS = 4  # Tiles from where it first rose that it comes up


class Boss:
    kind = "kbd"
    deadly = DEADLY  # How many hits kill, if any do
    under = 0  # Ticks until it comes back up, if it dives
    form = None
    clouds = hurts = ()

    def __init__(self, tile, place, health, at):
        self.tile = tile  # Its middle. It is three tiles square.
        self.place = place
        self.health = self.full = health
        self.at = at  # The tick it landed
        self.left = STAY
        self.rest = REST
        self.breath = None  # What it breathes, at which tile, and in how many ticks
        self.attack = None  # What Jad is about to do, to whom, and in how many ticks
        self.hits = []  # The latest blows: who, how hard and when
        self.ending = None  # "slain" or "gone", as it leaves
        self._settle(tile)

    def _settle(self, tile):
        self.tile = x, y = tile
        self.tiles = frozenset((x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1))

    def apart(self, tile):
        """How many tiles away its nearest side is"""
        return max(abs(tile[0] - self.tile[0]), abs(tile[1] - self.tile[1])) - 1

    def in_breath(self, tile):
        """Whether the breath on its way will land on a tile, or one beside it"""
        return bool(self.breath) and max(abs(tile[0] - self.breath["x"]), abs(tile[1] - self.breath["y"])) <= 1

    def end(self, how):
        self.ending, self.left, self.breath, self.attack = how, LEAVES, None, None

    def wait(self):
        """Lets everyone come back from a meeting first."""
        self.breath = self.attack = None

    def tick(self, near):
        """One tick, given the tiles of those near it. True if a breath lands."""
        self.left -= 1
        if self.ending:
            return False
        if self.left <= 0:
            self.end("gone")
            return False
        if self.breath:
            self.breath["ticks"] -= 1
            if self.breath["ticks"] <= -SHOWN:
                self.breath = None
                self.rest = REST
            return bool(self.breath) and self.breath["ticks"] == 0
        self.rest -= 1
        if self.rest <= 0 and near:
            x, y = random.choice(near)
            self.breath = {"kind": random.choice(BREATHS), "x": x, "y": y, "ticks": WARNING}
        return False


class Jad(Boss):
    kind = "jad"

    def __init__(self, *args):
        super().__init__(*args)
        self.rest = JAD_REST
        self.attacks = 0

    def wait(self):
        super().wait()
        self.rest = JAD_REST

    def tick(self, fighters):
        """One tick, given the ids of those fighting him. True if an attack lands.

        Whoever he goes for when he starts, it follows wherever they run.
        """
        self.left -= 1
        if self.ending:
            return False
        if self.attack:  # He finishes that before he leaves.
            self.attack["ticks"] -= 1
            if self.attack["ticks"] <= -SHOWN:
                self.attack = None
                self.rest = JAD_REST - SHOWN
            return bool(self.attack) and self.attack["ticks"] == 0
        if self.left <= 0:
            self.end("gone")
            return False
        if fighters:
            self.rest -= 1
            if self.rest <= 0:
                self.attacks += 1
                self.attack = {"id": self.attacks, "kind": random.choice(STYLES), "ticks": WIND_UP, "on": dict.fromkeys(fighters)}
        return False


class Zulrah(Boss):
    kind = "zulrah"
    deadly = 3

    def __init__(self, *args):
        super().__init__(*args)
        self.home = self.tile
        self.left = ZULRAH_STAYS
        self.form = "green"
        self.since = FORM_LASTS  # Ticks until it dives
        self.rest = SPIT_REST
        self.attacks = 0
        self.clouds = []  # Venom on the ground: its middle, ticks left and whom it has hurt
        self.hurts = []  # The latest times its tail or venom hurt someone

    def move(self, tile, place):
        self.place = place
        self._settle(tile)

    def end(self, how):
        super().end(how)
        self.clouds = []
        self.under = 0

    def wait(self):
        super().wait()
        self.clouds = []
        self.rest = SPIT_REST

    def _aim(self, near, kind):
        x, y = random.choice(near)
        self.breath = {"kind": kind, "x": x, "y": y, "ticks": WARNING}

    def tick(self, fighters, near):
        """One tick, given the ids of those fighting it and the tiles of those near it.

        Gives what happens: "attack" or "breath" as one lands, and "rise" as it is
        about to come up, which is when to move it.
        """
        events = set()
        self.left -= 1
        if self.ending:
            return events
        for cloud in self.clouds:
            cloud["left"] -= 1
        self.clouds = [cloud for cloud in self.clouds if cloud["left"] > 0]
        for name in ("attack", "breath"):
            going = getattr(self, name)
            if not going:
                continue
            going["ticks"] -= 1
            if going["ticks"] == 0:
                events.add(name)
                if going["kind"] == "venom":
                    self.clouds.append({"x": going["x"], "y": going["y"], "left": CLOUD_LASTS, "hurt": set()})
            elif going["ticks"] <= -SHOWN:
                setattr(self, name, None)
        if self.attack or self.breath:  # It finishes those first.
            return events
        if self.left <= 0:
            self.end("gone")
        elif self.under:
            self.under -= 1
            if not self.under:
                self.form = random.choice([form for form in FORMS if form != self.form])
                self.since, self.rest = FORM_LASTS, SPIT_REST
                events.add("rise")
        else:
            self.since -= 1
            if self.since <= 0:
                self.under = DIVES
            elif fighters:
                self.rest -= 1
                if self.rest <= 0:
                    self.rest = SPIT_REST - SHOWN
                    if self.form == "red":
                        if near:
                            self._aim(near, "tail")
                    else:
                        self.attacks += 1
                        self.attack = {"id": self.attacks, "kind": FORMS[self.form], "ticks": SPIT_WIND, "on": dict.fromkeys(fighters)}
                        if near and random.random() < VENOM:
                            self._aim(near, "venom")
        return events
