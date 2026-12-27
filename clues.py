"""Clue scrolls: short trails for one player, with a casket at the end.

Skillers sometimes find one as they finish a task, and PKers on whoever they
kill, so having one says nothing about what someone is. Only its owner is told
about it, though anyone can watch them dig. The page is never sent an answer,
apart from what the scroll itself gives away.
"""

import random
import re

FOUND = 1 / 3  # How often there is one
STEPS = 3  # Unless the host changes it
MOST_STEPS = 8
KINDS = ["emote", "anagram", "map", "bearings"]
RARE = 1 / 50  # How often each of these is in a casket
RARES = {"rangerhat": "Ranger hat", "pickaxe": "3rd age pickaxe", "rangerboots": "pair of Ranger boots", "wizardboots": "pair of Wizard boots"}
DIG_LENGTH = 3  # Ticks
NEAR = 1  # Tiles from the spot that will do
WIDE, TALL = 13, 11  # Tiles on the picture of a map
JUNK = [
    "a black pickaxe", "3 noted willow shortbows", "a mithril full helm, slightly dented", "10 purple sweets",
    "a leather cowl", "22 law runes", "a studded body (g). So close!", "a saradomin page 2", "a rotten tomato",
    "an unidentified herb", "a single left boot", "15 noted trout", "a blue beret", "a wooden shield",
]  # fmt: skip
ACTS = {
    "wave": "Wave", "bow": "Take a bow", "cheer": "Cheer", "clap": "Clap", "laugh": "Laugh", "cry": "Cry",
    "think": "Have a think", "angry": "Get angry", "dance": "Dance", "jig": "Dance a jig", "spin": "Spin",
    "headbang": "Headbang",
}  # fmt: skip


def scramble(name):
    """The letters of each word in another order"""

    def mixed(match):
        word = match[0]
        if len(set(word)) < 2:
            return word
        while (other := "".join(random.sample(word, len(word)))) == word:
            pass
        return other

    return re.sub(r"[A-Z]{3,}", mixed, name.upper().replace("'", ""))


def steps_between(start, end):
    (ax, ay), (bx, by) = start, end
    parts = [(abs(bx - ax), "west" if bx < ax else "east"), (abs(by - ay), "north" if by < ay else "south")]
    return " and ".join(f"{n} step{'s' if n > 1 else ''} {way}" for n, way in parts if n)


class Clue:
    def __init__(self, game_map, count=STEPS):
        self.map = game_map
        self.at = 0  # Which step they are on
        ground = [t for t in game_map._anywhere() if game_map.objects[t[1]][t[0]] == " "]
        self.places = sorted({name for t in ground if (name := game_map.room_at(*t))})
        # All four kinds in some order, and then the same again
        kinds = (random.sample(KINDS, len(KINDS)) * count)[:count]
        rooms = random.sample(self.places, count)
        self.steps = []
        for kind, room in zip(kinds, rooms):
            step = {"kind": kind, "room": room if kind in ("emote", "anagram") else None, "spot": random.choice(ground)}
            if kind == "emote":
                step["act"] = random.choice(list(ACTS))
                step["text"] = f"{ACTS[step['act']]} here: {room}."
            elif kind == "anagram":
                step["text"] = f"This anagram reveals where to dig: {scramble(room)}"
            elif kind == "map":
                step["text"] = "X marks the spot. Dig there."
                x, y = step["spot"]
                most = [game_map.width - WIDE, game_map.height - TALL]
                corner = [x - random.randint(2, WIDE - 3), y - random.randint(2, TALL - 3)]
                step["left"], step["top"] = [max(0, min(end, n)) for n, end in zip(corner, most)]
            else:
                while step["spot"] == game_map.bell:
                    step["spot"] = random.choice(ground)
                step["text"] = f"Start at the bell. Dig {steps_between(game_map.bell, step['spot'])}."
            self.steps.append(step)

    @property
    def step(self):
        return self.steps[self.at]

    @property
    def finished(self):
        return self.at >= len(self.steps)

    def _right(self, tile):
        """Whether this is the place for the step they are on"""
        if self.step["room"]:
            return self.map.room_at(*tile) == self.step["room"]
        x, y = self.step["spot"]
        return max(abs(tile[0] - x), abs(tile[1] - y)) <= NEAR

    def act(self, kind, tile):
        """They did an emote. True if that was the step."""
        done = self.step["kind"] == "emote" and kind == self.step["act"] and self._right(tile)
        self.at += done
        return done

    def dig(self, tile):
        done = self.step["kind"] != "emote" and self._right(tile)
        self.at += done
        return done

    def view(self):
        step = self.step
        view = {"step": self.at + 1, "of": len(self.steps), "text": step["text"], "dig": step["kind"] != "emote"}
        if step["kind"] == "map":
            view["map"] = {"left": step["left"], "top": step["top"], "wide": WIDE, "tall": TALL, "x": step["spot"][0], "y": step["spot"][1]}
        return view


def open_casket():
    """The key of a rare in it, or None, and what else is"""
    roll = random.random()
    rare = next((key for i, key in enumerate(RARES) if i * RARE <= roll < (i + 1) * RARE), None)
    return rare, random.choice(JUNK)
