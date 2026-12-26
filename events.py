"""Random events: visitors a PKer sends to everyone, who each want something.

Each runs on the server, one step per game tick, like the tasks. It has:
  click(choice)  the player picked something
  tick()         one game tick passes
  won            None until it is settled, then True or False
  view()         what the player's window shows
"""

import random

PATIENCE = 30  # Ticks before a visitor gives up on you


class Visitor:
    def __init__(self):
        self.left = PATIENCE
        self.won = None
        self.leaving = False

    def click(self, choice):
        if self.won is None and type(choice) is int and 0 <= choice < len(self.choices):
            self.pick(choice)

    def tick(self):
        self.left -= 1
        if self.left <= 0 and self.won is None:
            self.won = False


class Genie(Visitor):
    """Rub the lamp until it works."""

    RUBS = 3
    choices = ["lamp"]

    def __init__(self):
        super().__init__()
        self.rubs = 0

    def pick(self, choice):
        self.rubs += 1
        self.won = self.rubs >= self.RUBS or None

    def view(self):
        return {"kind": "genie", "choices": self.choices, "rubs": self.rubs}


class SandwichLady(Visitor):
    """Take the one she offers."""

    FOOD = ["baguette", "triangle sandwich", "square sandwich", "bread roll", "meat pie", "kebab", "chocolate bar"]

    def __init__(self):
        super().__init__()
        self.choices = random.sample(self.FOOD, 6)
        self.offer = random.choice(self.choices)

    def pick(self, choice):
        self.won = self.choices[choice] == self.offer

    def view(self):
        return {"kind": "sandwich", "choices": self.choices, "offer": self.offer}


class EvilBob(Visitor):
    """Give him the fish he is thinking of."""

    FISH = ["shrimps", "anchovies", "lobster", "trout", "tuna", "swordfish", "shark"]

    def __init__(self):
        super().__init__()
        self.choices = random.sample(self.FISH, 6)
        self.wants = random.choice(self.choices)

    def pick(self, choice):
        self.won = self.choices[choice] == self.wants

    def view(self):
        return {"kind": "bob", "choices": self.choices, "wants": self.wants}


class Frogs(Visitor):
    """Kiss the one with the crown, who keeps hopping about."""

    FROGS = 6
    STAYS_FOR = 4

    def __init__(self):
        super().__init__()
        self.royal = self.before = random.randrange(self.FROGS)
        self.stay = self.STAYS_FOR

    @property
    def choices(self):
        return ["royal frog" if i == self.royal else "frog" for i in range(self.FROGS)]

    def pick(self, choice):
        # A click can be on its way when they hop, so where they just were counts too.
        self.won = choice in (self.royal, self.before)

    def tick(self):
        super().tick()
        self.stay -= 1
        self.before = self.royal
        if self.stay <= 0 and self.won is None:
            self.royal = random.choice([i for i in range(self.FROGS) if i != self.royal])
            self.stay = self.STAYS_FOR

    def view(self):
        return {"kind": "frogs", "choices": self.choices}


class QuizMaster(Visitor):
    """Spot the odd one out."""

    GROUPS = {
        "fish": ["shrimps", "lobster", "trout", "tuna", "swordfish", "shark"],
        "herbs": ["guam", "tarromin", "harralander", "ranarr"],
        "combat": ["melee", "ranged", "magic"],
    }

    def __init__(self):
        super().__init__()
        most, odd = random.sample(list(self.GROUPS), 2)
        self.odd = random.choice(self.GROUPS[odd])
        self.choices = [*random.sample(self.GROUPS[most], 3), self.odd]
        random.shuffle(self.choices)

    def pick(self, choice):
        self.won = self.choices[choice] == self.odd

    def view(self):
        return {"kind": "quiz", "choices": self.choices}


EVENTS = [Genie, SandwichLady, EvilBob, Frogs, QuizMaster]
