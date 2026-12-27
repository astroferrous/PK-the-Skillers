"""Fog, rain and nightfall, which come and go during a game.

Each makes everyone see less far for a while, or until the next meeting if the
host wants, whatever their role. It thickens and clears one tile at a time. You
can still see all of the building you are in. Rain brings lightning, which shows
everyone the whole map for a moment.
"""

import random

# How many tiles less everyone sees while each is at its thickest
KINDS = {"fog": 4, "rain": 2, "night": 3}
COMING = {
    "fog": "A thick fog is rolling in. Nobody can see far.",
    "rain": "It is starting to pour. You see less, and the rain drowns out footsteps.",
    "night": "Night is falling. Stay near the lights!",
}
GOING = {"fog": "The fog has lifted.", "rain": "The rain has stopped.", "night": "The sun is up again."}
FIRST = (50, 75)  # Ticks into a round: 30 to 45 seconds
BETWEEN = (50, 100)  # And from one to the next
LASTS = (60, 80)  # 36 to 48 seconds
STEP = 3  # Ticks for each tile that it closes in by
STRIKES = (14, 26)  # Ticks between flashes of lightning: 8 to 16 seconds
NEAREST = 3  # It never leaves anyone seeing less far than this.


class Weather:
    """What it is like out there. Starts out clear."""

    def __init__(self):
        self.kind = None
        self.last = None  # The one before, as the same never comes twice in a row
        self.clear()

    def clear(self):
        """A round begins, or everyone is called to a meeting"""
        self.last = self.kind or self.last
        self.kind = None
        self.depth = 0  # Tiles
        self.age = 0
        self.flash = False  # Lightning, for this tick only
        self.strike = 0  # Ticks until the next
        self.left = 0  # None if it stays all round
        self.wait = random.randint(*FIRST)

    def begin(self, kind, all_round=False):
        self.kind = kind
        self.age = 0
        self.strike = random.randint(*STRIKES)
        self.left = None if all_round else random.randint(*LASTS)

    def tick(self, all_round=False):
        """One tick of play. Returns what to tell everyone, if anything."""
        if not self.kind:
            self.wait = 0 if all_round else self.wait - 1
            if self.wait > 0:
                return None
            self.begin(random.choice([kind for kind in KINDS if kind != self.last]), all_round)
            return COMING[self.kind]
        self.age += 1
        self.strike -= 1
        self.flash = self.kind == "rain" and self.strike <= 0
        if self.flash:
            self.strike = random.randint(*STRIKES)
        if self.left is not None:
            self.left -= 1
        if self.left == 0:
            gone = self.kind
            self.clear()
            self.wait = random.randint(*BETWEEN)
            return GOING[gone]
        self.depth = min(KINDS[self.kind], self.age // STEP, KINDS[self.kind] if self.left is None else self.left // STEP)
        return None

    def dims(self, reach):
        """How far someone sees who could see this far on a clear day"""
        return max(min(reach, NEAREST), reach - self.depth)

    def view(self):
        return self.kind and {"kind": self.kind, "depth": self.depth / KINDS[self.kind], "flash": self.flash, "seconds": self.left and -(-self.left * 6 // 10)}
