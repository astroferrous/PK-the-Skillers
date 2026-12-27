"""The puzzle on some of the doors in the Barrows tunnels.

Three pictures are shown, and you pick the one that comes next. Which of the
choices is right never leaves the server.
"""

import random
from dataclasses import dataclass

CHOICES = 3
STUCK = 4  # Ticks the door does nothing after a wrong answer


def runs(lowest, highest, steps):
    """Every four numbers in a row, going up or down evenly"""
    return [[n + step * i for i in range(4)] for n in range(lowest, highest + 1) for step in steps if lowest <= n + step * 3 <= highest]


def make():
    """The three pictures, the one that comes next, and two that do not."""
    # An arrow turning, in eighths of the way round, or a shape gaining or losing sides
    arrow = random.random() < 0.4
    if arrow:
        start, step = random.randrange(8), random.choice((-2, -1, 1, 2))
        first, form = "turn", [(start + step * i) % 8 for i in range(4)]
    else:
        first, form = "sides", random.choice([*runs(3, 6, (-1, 1)), *([n] * 4 for n in (3, 4, 5, 6))])
    dots = random.choice([*runs(1, 5, (-1, 1)), *([n] * 4 for n in (1, 2, 3))])
    dark = random.choice([[False, True, False, True], [True, False, True, False], [False] * 4, [True] * 4])
    if sum(len(set(row)) > 1 for row in (form, dots, dark)) < 2:
        return make()  # Two things change, so that it takes a moment.
    pictures = [{first: a, "dots": b, "dark": c} for a, b, c in zip(form, dots, dark)]
    right = pictures[3]
    others = []
    for a in range(8) if arrow else range(3, 7):
        for b in range(1, 6):
            for c in (False, True):
                one = {first: a, "dots": b, "dark": c}
                # Close enough to the right one that it takes a proper look
                if one != right and abs(b - right["dots"]) <= 1 and (one in pictures or sum(one[k] != right[k] for k in one) == 1):
                    others.append(one)
    return pictures[:3], right, random.sample(others, CHOICES - 1)


@dataclass
class Puzzle:
    """What someone at a door is looking at."""

    door: tuple  # Every tile of it
    wait: int = 0  # Ticks until they can answer
    wrong: int = 0  # Answers that were not right

    def __post_init__(self):
        self.shuffle()

    def shuffle(self):
        self.shown, right, others = make()
        self.choices = random.sample([right, *others], CHOICES)
        self.answer = self.choices.index(right)

    def pick(self, choice):
        """Whether that opened it. A wrong answer changes the pictures."""
        if self.wait or type(choice) is not int or not 0 <= choice < CHOICES:
            return False
        if choice == self.answer:
            return True
        self.wrong += 1
        self.wait = STUCK
        self.shuffle()
        return False

    def view(self):
        return {"shown": self.shown, "choices": self.choices, "stuck": self.wait > 0, "wrong": self.wrong}
