"""Fog, rain or night, as the host chose, for the whole of a game.

Each makes everyone see less far, whatever their role. You can still see all of
the building you are in. Rain brings lightning, which shows everyone the whole
map for a moment.
"""

import random

# How many tiles less everyone sees in each. The setting numbers them from 1, as 0 is off.
KINDS = {"fog": 4, "rain": 2, "night": 3}
COMING = {
    "fog": "There is a thick fog. Nobody can see far.",
    "rain": "It is pouring. You see less, and the rain drowns out footsteps.",
    "night": "It is night. Stay near the lights!",
}
STRIKES = (14, 26)  # Ticks between flashes of lightning: 8 to 16 seconds
NEAREST = 3  # It never leaves anyone seeing less far than this.


class Weather:
    """What it is like out there. Clear until a game begins."""

    def __init__(self):
        self.kind = None
        self.flash = False  # Lightning, for this tick only
        self.strike = 0  # Ticks until the next

    def begin(self, kind):
        self.kind = kind
        self.flash = False
        self.strike = random.randint(*STRIKES)

    def tick(self):
        """One tick of play"""
        self.strike -= 1
        self.flash = self.kind == "rain" and self.strike <= 0
        if self.flash:
            self.strike = random.randint(*STRIKES)

    def dims(self, reach):
        """How far someone sees who could see this far on a clear day"""
        return max(min(reach, NEAREST), reach - KINDS.get(self.kind, 0))

    def view(self):
        return self.kind and {"kind": self.kind, "flash": self.flash}
