"""The PvP arena: two teams fight with the weapons they have unlocked, until only one is left."""

import random
from dataclasses import dataclass, field

import progress

TEAMS = (1, 2)
HEALTH = 200  # Unless the host changes them
SHARKS = 20
HEAL = 50
EAT_WAIT = 3  # Ticks before they can eat, or strike, again
SPECIAL_FULL = 100
SPECIAL_COST = 50
SPECIAL_BACK = 1.2  # A tick, which makes 2 a second
FREEZE_LENGTH = 8  # Ticks that ice barrage holds someone
SPLASH_CHANCE = 0.2
HIT_CHANCE = 0.85
GAME_LENGTH = 1000  # Ticks, or 10 minutes. Then whoever is doing better wins.
LAST_CALL = 200
SHORT, FAR = 1, 6  # Tiles that melee reaches, and that staves and bows do


@dataclass(frozen=True)
class Weapon:
    """How it hits when it is not a special attack, which are in SPECS in game.py."""

    style: str
    speed: int  # Ticks between one attack and the next
    most: int
    reach: int = SHORT


FISTS = Weapon("melee", 4, 12)
WEAPONS = {
    "dds": Weapon("melee", 4, 14),
    "scimitar": Weapon("melee", 4, 16),
    "voidwaker": Weapon("melee", 4, 18),
    "whip": Weapon("melee", 4, 20),
    "godsword": Weapon("melee", 6, 28),
    "claws": Weapon("melee", 4, 16),
    "scythe": Weapon("melee", 5, 28),
    "greataxe": Weapon("melee", 7, 36),
    "pickaxe": Weapon("melee", 5, 15),
    "staff": Weapon("magic", 5, 20, FAR),
    "trident": Weapon("magic", 4, 18, FAR),
    "shadow": Weapon("magic", 5, 28, FAR),
    "twistedbow": Weapon("ranged", 5, 28, FAR),
    "bowfa": Weapon("ranged", 4, 22, FAR),
    "blowpipe": Weapon("ranged", 2, 10, FAR),
}
NO_SPECIAL = {None, "greataxe", "pickaxe"}
# Bots have nothing unlocked, so they are lent one of each style, and none of the best.
LENT = (("dds", "scimitar", "whip", "voidwaker"), ("staff", "trident"), ("blowpipe", "bowfa"))


@dataclass
class Fighter:
    gear: dict  # What they came with, which they get back
    weapons: list
    health: int
    sharks: int
    special: float = SPECIAL_FULL
    armed: bool = False  # Whether their next attack is a special one
    target: int | None = None
    eat_wait: int = 0
    dealt: int = 0
    kills: int = 0
    eaten: int = 0
    plan: dict = field(default_factory=dict)  # Only for bots


class Arena:
    def __init__(self, lobby):
        self.lobby = lobby
        self.fighters = {}
        self.full = HEALTH  # What everyone starts this game with
        self.left = GAME_LENGTH

    # ----- Teams -----

    def smaller(self):
        """The team that needs someone the most"""
        teams = [p.team for p in self.lobby.players.values()]
        return min(TEAMS, key=teams.count)

    def empty_team(self):
        teams = {p.team for p in self.lobby.players.values() if p.away is None}
        return next((team for team in TEAMS if team not in teams), None)

    # ----- The game -----

    def start(self, everyone):
        """Everyone goes to their own side, with full health and all their sharks."""
        self.left = GAME_LENGTH
        self.full = self.lobby.settings["health"]
        self.fighters = {}
        spots = {team: random.sample(self.lobby.map.arena[team - 1], len(self.lobby.map.arena[team - 1])) for team in TEAMS}
        for p in everyone:
            weapons = [w for w in WEAPONS if progress.may_wield(p.skills, "weapon", w)]
            if p.bot:
                weapons = [random.choice(some) for some in LENT]
            self.fighters[p.id] = Fighter(dict(p.gear), weapons, self.full, self.lobby.settings["sharks"])
            if p.bot:
                self.swap(p, random.choice(weapons))
            p.x, p.y = spots[p.team].pop()
            p.swing_wait = 0

    def finish(self):
        for p in self.lobby.players.values():
            if p.id in self.fighters:
                p.gear = self.fighters[p.id].gear

    def of(self, player):
        """Their side of the fight, if they are still in it"""
        return self.fighters.get(player.id) if self.lobby.phase == "play" and player.alive else None

    def foes(self, player):
        return [p for p in self.lobby.players.values() if p.team != player.team and self.of(p)]

    def weapon(self, player):
        return WEAPONS.get(player.gear["weapon"], FISTS)

    def attack(self, player, target_id):
        fighter = self.of(player)
        if fighter and type(target_id) is int and any(p.id == target_id for p in self.foes(player)):
            self.lobby._stand_still(player)
            fighter.target = target_id

    def stop(self, player):
        if player.id in self.fighters:
            self.fighters[player.id].target = None

    def swap(self, player, item):
        """Another weapon, or None for bare hands. A shield goes away for two hands, and comes back."""
        fighter = self.fighters.get(player.id)
        if not fighter or not player.alive or not (item is None or (type(item) is str and item in fighter.weapons)):
            return
        two = progress.ITEMS.get(item, {}).get("twoHanded")
        player.gear = {**player.gear, "weapon": item, "shield": None if two else fighter.gear["shield"]}
        if item in NO_SPECIAL:
            fighter.armed = False

    def ready_special(self, player, on):
        """Make their next attack a special one, or not after all."""
        fighter = self.of(player)
        if fighter:
            fighter.armed = on is True and fighter.special >= SPECIAL_COST and player.gear["weapon"] not in NO_SPECIAL

    def eat(self, player):
        fighter = self.of(player)
        if not fighter or not fighter.sharks or fighter.eat_wait or fighter.health >= self.full:
            return
        fighter.sharks -= 1
        fighter.eaten += 1
        fighter.health = min(self.full, fighter.health + self.lobby.settings["heal"])
        fighter.eat_wait = EAT_WAIT
        player.swing_wait = max(player.swing_wait, EAT_WAIT)

    def in_reach(self, player, target):
        reach = self.weapon(player).reach
        if reach > SHORT:
            here = self.lobby.map
            return target.tile in here.sight_from(*player.tile, reach) and here.clear_shot(player.tile, target.tile)
        return player.tile == target.tile or [tuple(t) for t in self.lobby.map.find_path(player.tile, target.tile)] == [target.tile]

    def chase(self):
        """Before anyone moves: walk after whoever they are attacking, until they can reach them."""
        for p in self.lobby.players.values():
            fighter = self.of(p)
            if not fighter or fighter.target is None:
                continue
            target = self.lobby.players.get(fighter.target)
            if not target or not self.of(target) or p.away is not None:
                fighter.target = p.following = None
                p.path.clear()
            elif self.in_reach(p, target):
                p.following = None
                p.path.clear()
            else:
                p.following = target.id

    def tick(self):
        """After everyone has moved"""
        lobby = self.lobby
        blows = []
        for p in random.sample(list(lobby.players.values()), len(lobby.players)):
            fighter = self.of(p)
            if not fighter:
                continue
            fighter.eat_wait = max(0, fighter.eat_wait - 1)
            fighter.special = min(SPECIAL_FULL, fighter.special + SPECIAL_BACK)
            p.swing_wait = max(0, p.swing_wait - 1)
            target = lobby.players.get(fighter.target)
            if target and self.of(target) and not p.swing_wait and self.in_reach(p, target):
                blows.append((p, target, self.strike(p, fighter, target)))
        # All at once, so that two people can finish each other off.
        for p, target, damage in blows:
            theirs = self.fighters[target.id]
            dealt = min(damage, theirs.health)
            theirs.health -= dealt
            self.fighters[p.id].dealt += dealt
            if dealt and not theirs.health:
                self.fighters[p.id].kills += 1
                lobby._announce(f"{p.name} has defeated {target.name}!")
            # Anyone just standing there hits back.
            if theirs.target is None and not target.path and not target.steps and target.goal is None and target.away is None:
                theirs.target = p.id
        for p in list(lobby.players.values()):
            if self.of(p) and not self.fighters[p.id].health:
                lobby.fall(p)
        self.left -= 1
        if self.left == LAST_CALL:
            lobby._announce("2 minutes left! Then the team with the most people standing wins.")
        self.check()

    def strike(self, player, fighter, target):
        """One attack, special if they asked for that. How much it hurts"""
        lobby = self.lobby
        item, weapon = player.gear["weapon"], self.weapon(player)
        special = fighter.armed and fighter.special >= SPECIAL_COST and item not in NO_SPECIAL
        player.swing_wait = weapon.speed
        player.swung = lobby.tick_count
        dx, dy = target.x - player.x, target.y - player.y
        if dx or dy:
            player.facing = ((dx > 0) - (dx < 0), 0) if abs(dx) >= abs(dy) else (0, (dy > 0) - (dy < 0))
        if special:
            fighter.special -= SPECIAL_COST
            fighter.armed = False
        if special and item == "staff":  # Ice barrage
            splash = random.random() < SPLASH_CHANCE
            hits = [0 if splash else random.randint(10, 30)]
            lobby.show_barrage(player, target, splash)
            if not splash:
                target.frozen = max(target.frozen, FREEZE_LENGTH)
        elif special:
            hits = lobby.special_hits(item)
        else:
            hits = [random.randint(1, weapon.most) if random.random() < HIT_CHANCE else 0]
        lobby.show_hits(player, target, item or "fists", hits, special)
        return sum(hits)

    def standing(self):
        """How many each team has left, and their health together"""
        teams = {team: [0, 0] for team in TEAMS}
        for p in self.lobby.players.values():
            if self.of(p):
                teams[p.team][0] += 1
                teams[p.team][1] += self.fighters[p.id].health
        return teams

    def check(self):
        """Whether it is over"""
        if self.lobby.phase != "play" or not self.fighters:
            return
        one, two = self.standing().values()
        if one[0] and two[0] and self.left > 0:
            return
        late = bool(one[0] and two[0])
        if one == two:
            self.lobby._finish("draw", "Time ran out, and nobody was ahead." if late else "Everyone fell at once.")
            return
        best, other = (1, 2) if one > two else (2, 1)
        self.lobby._finish(f"team{best}", f"Time ran out with Team {best} ahead." if late else f"Nobody is left on Team {other}.")

    # ----- Bots -----

    def think(self, bot):
        """What a bot does this tick. They all fight much alike."""
        me = self.of(bot)
        foes = self.foes(bot)
        if not me or not foes:
            return
        if me.health <= me.plan.setdefault("eats", self.full * random.uniform(0.35, 0.6)) and me.sharks and random.random() < 0.5:
            self.eat(bot)
            me.plan.pop("eats")
        far = lambda p: max(abs(p.x - bot.x), abs(p.y - bot.y))
        target = next((p for p in foes if p.id == me.target), None)
        if not target or random.random() < 0.04:
            # Someone near, and hurt if there is a choice
            target = min(foes, key=lambda p: far(p) + self.fighters[p.id].health / 25 + random.random() * 4)
            self.attack(bot, target.id)
        if random.random() < 0.06 or (self.weapon(bot).style == "melee" and far(target) > 6 and random.random() < 0.3):
            self.swap(bot, random.choice(me.weapons[1:] if far(target) > 4 else me.weapons))
        if me.special >= SPECIAL_COST and not me.armed and random.random() < 0.15:
            self.ready_special(bot, True)

    # ----- What people are told -----

    def view(self, player):
        fighter = self.of(player)
        return {
            "full": self.full,
            "seconds": -(-self.left * 6 // 10),
            "health": {p.id: self.fighters[p.id].health for p in self.lobby.players.values() if p.id in self.fighters},
            "you": {
                "health": fighter.health,
                "sharks": fighter.sharks,
                "eating": fighter.eat_wait > 0,
                "special": int(fighter.special),
                "armed": fighter.armed,
                "canSpecial": player.gear["weapon"] not in NO_SPECIAL,
                "target": fighter.target,
                "weapons": [{"item": item, "style": WEAPONS[item].style} for item in fighter.weapons],
            }
            if fighter
            else None,
        }

    def summary(self):
        return {id: {"dealt": f.dealt, "felled": f.kills, "sharks": f.eaten} for id, f in self.fighters.items()}
