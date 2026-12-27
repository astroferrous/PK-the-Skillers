"""How bots play the Barrows with PKers: digging, fighting the brothers and
hunting in the crypts. The rest of them, such as meetings, is in bots.py.

They only go by what their character can see, like everywhere else.
"""

import random

from barrows import BROTHERS

BREAK = (3, 20)  # Ticks they look about between two things
STRAY = 0.12  # How often they look in on another crypt first
SLIP = 0.12  # How often they pray wrong at first


def apart(a, b):
    return max(abs(a[0] - b[0]), abs(a[1] - b[1]))


class Delver:
    """The part of a Bot that is only for the Barrows."""

    def new_delve(self):
        self.were = {}  # Player id: where they stood last tick, for those in sight
        self.fighters = set()  # Whoever had a brother on them then
        self.passage_user = None  # Who they saw use a secret passage
        self.went_down = None  # The tick and mound where a PKer saw someone dig
        self.been = []  # Rooms they were in, latest last
        self.goal = None  # Where they are off to: what to do, where, and in whose crypt
        self.puzzling = None  # Ticks until they answer a door
        self.prayed = None  # The brother they have made up their mind about

    # ----- Getting about -----

    def cell(self):
        """Whose crypt they are in, "tunnels", or None above ground"""
        hunt = self.crew.lobby.hunt
        return hunt.crypt(self.me) or ("tunnels" if hunt.below(self.me) else None)

    def travel(self, action, spot, key=None):
        """One leg of the way to do something, in someone's crypt or above ground."""
        lobby, me = self.crew.lobby, self.me
        cell = self.cell()
        if cell == key:
            lobby.go_and_do(me, action, *spot)
        elif cell == "tunnels":
            return False  # There is no way back out.
        elif cell:
            here = lobby.hunt.place["brothers"][cell]
            pair = next(p for p in lobby.hunt.place["joined"] if cell in p)
            unseen = not any(not lobby.players[i].imposter for i in self.visible if i in lobby.players)
            if me.imposter and me.alive and key in pair and unseen and me.trapdoor_wait == 0:
                lobby.go_and_do(me, "trapdoor", *here["passage"])
            else:
                lobby.go_and_do(me, "climb", *here["stairs"])
        else:
            x, y = lobby.hunt.place["brothers"][key]["mound"]
            lobby.go_and_do(me, "dig", x + random.randint(-1, 1), y + random.randint(-1, 1))
        return True

    def set_off(self, action, spot, key=None):
        self.goal = (action, spot, key)

    def carry_on(self):
        """Keep going to wherever they were off to, one leg at a time."""
        me = self.me
        if not self.goal:
            return False
        if me.errand or me.path or me.frozen or me.steps:
            return True
        action, spot, key = self.goal
        if self.cell() == key:
            self.goal = None  # The last leg
        if not self.travel(action, spot, key):
            self.goal = None
        return True

    def visit(self, key):
        """Go and see who is in a crypt."""
        x, y = self.crew.lobby.hunt.place["brothers"][key]["rise"]
        self.set_off("look", (x + random.randint(-1, 3), y), key)

    # ----- What they notice -----

    def look_below(self, others):
        """Only PKers can use the passages, so seeing someone do it settles it."""
        lobby, me = self.crew.lobby, self.me
        hunt = lobby.hunt
        room = lobby.map.room_at(*me.tile)
        if room and room != "Camp" and self.been[-1:] != [room]:
            self.been.append(room)
        now = {p.id: p.tile for p in others}
        key = hunt.crypt(me)
        spot = tuple(hunt.place["brothers"][key]["passage"]) if key else None
        for i in {*now} ^ {*self.were}:
            p = lobby.players.get(i)
            tile = now.get(i) or self.were[i]
            if not p or not p.alive:
                continue
            if me.imposter:
                mound = hunt.mound(tile)
                if i in self.were and mound and not key and not p.imposter:
                    self.went_down = lobby.tick_count, mound
            elif key and key == self.was_in and not lobby.in_the_dark(me) and i not in self.fighters:
                # Gone from beside the slab, or there all of a sudden
                gone = i in self.were and apart(tile, spot) <= 1
                if (gone or (i in now and tile == spot)) and self.passage_user is None:
                    self.passage_user = i
                    self.suspicion[i] += 10
        self.was_in, self.were = key, now
        self.fighters = {i for i in now if (r := hunt.runners.get(i)) and r.foe}

    # ----- Fighting -----

    def duel(self):
        """Pray against the brother who has come for them, and hit back."""
        lobby, me = self.crew.lobby, self.me
        foe = lobby.foe(me)
        if not foe:
            self.prayed = None
            return False
        style = BROTHERS[foe.key]["style"]
        if me.prayer != style and random.random() < 0.4:
            wrong = self.prayed is not foe and random.random() < SLIP
            self.prayed = foe
            choice = random.choice([s for s in ("magic", "ranged", "melee") if s != style]) if wrong else style
            if me.prayer != choice:
                lobby.pray(me, choice)
        if not me.fighting and not me.path and not me.errand:
            lobby.attack(me)
        return True

    def open_door(self):
        """Look a puzzle over, and mostly get it right."""
        lobby, me = self.crew.lobby, self.me
        puzzle = lobby.hunt.runners[me.id].puzzle
        if not puzzle:
            self.puzzling = None
            return False
        if puzzle.wait:
            return True
        if self.puzzling is None:
            self.puzzling = random.randint(5, 13)
        self.puzzling -= 1
        if self.puzzling <= 0:
            self.puzzling = None
            lobby.answer_door(me, puzzle.answer if random.random() < 0.8 else random.randrange(len(puzzle.choices)))
        return True

    # ----- As a skiller, or pretending to be one -----

    def delve(self):
        """Follow their route, then get to the chest."""
        lobby, me = self.crew.lobby, self.me
        if self.duel():
            return
        if self.open_door():
            return
        if me.alive and not me.imposter and self.relight():
            return
        if self.carry_on():
            return
        hunt = lobby.hunt
        if hunt.opened and me.alive:
            self.reach_chest()
            return
        if self.rest > 0:
            self.rest -= 1
            return
        self.rest = random.randint(*BREAK)
        if me.alive and not me.imposter and not me.bell_used and lobby.bell_wait == 0 and not lobby.sabotage:
            if max([self.suspicion[p.id] for p in lobby._living()]) >= 2.2 and random.random() < 0.6:
                self.ringing = True
                self.set_off("bell", lobby.map.bell)
                return
        due = hunt.next_on(hunt.runners[me.id])
        if due and random.random() > STRAY:
            self.set_off("search", random.choice(hunt.place["brothers"][due]["coffin"]), due)
        elif due or random.random() < 0.6:
            self.visit(random.choice(list(BROTHERS)))
        else:
            self.set_off("look", random.choice(lobby.map.spawns))

    def reach_chest(self):
        lobby, me = self.crew.lobby, self.me
        hunt = lobby.hunt
        if self.cell() == "tunnels":
            if me.imposter:  # Lie in wait for them there.
                x, y = hunt.place["rise"]
                lobby.walk(me, x + random.randint(-1, 5), y)
                self.rest = 5
            else:
                lobby.go_and_do(me, "open", *hunt.place["chest"][0])
            return
        self.set_off("search", hunt.place["brothers"][hunt.tunnel]["coffin"][0], hunt.tunnel)

    def relight(self):
        """The braziers at the camp, unless they leave it to the others"""
        lobby, me = self.crew.lobby, self.me
        if not lobby.sabotage:
            self.duty = self.ignoring = None
            return False
        if self.ignoring or self.cell() == "tunnels":
            return False
        left = [s for s in lobby.map.repairs[lobby.sabotage] if s not in lobby.repaired]
        if self.duty not in left:
            if self.duty is None and random.random() < 0.5:
                self.ignoring = lobby.sabotage
                return False
            self.duty = random.choice(left)
            self.goal = None
        if lobby.repair_in_reach(me):
            lobby.repair(me)
        elif not self.goal and not me.errand:
            self.set_off("repair", self.duty)
        return self.carry_on() or True

    # ----- As a PKer -----

    def prowl(self):
        lobby, me = self.crew.lobby, self.me
        hunt = lobby.hunt
        living = lobby._living()
        crew = [p for p in living if not p.imposter]
        pkers = len(living) - len(crew)
        victims = [p for p in crew if p.id in self.visible]
        last = pkers == 1
        self.itching = self.itching + 1 if me.kill_wait == 0 else 0
        # Once the tunnel is open there is no time left to be careful.
        bold = (2 if last else 1) * min(4, 1 + self.itching / 80) * (3 if hunt.opened else 1)
        if not hunt.below(me):
            bold *= 0.3  # Anyone might be looking.
        wins = 2 * pkers >= len(living) - 1
        if self.fleeing > 0:
            self.fleeing -= 1
        elif me.kill_wait == 0:
            if lobby.kill_target(me):
                watching = len(victims) - 1
                if random.random() < bold * (0.2 if watching == 0 or wins else 0.015 if watching == 1 else 0.001):
                    lobby.kill(me)
                    if lobby.phase == "play":
                        self.slip_away()
                    return
            elif len(victims) == 1:
                if hunt.below(me) and not me.freeze_used and me.freeze_wait == 0 and lobby.freeze_targets(me) and random.random() < 0.15:
                    lobby.freeze(me)
                if me.following is None and random.random() < bold * 0.15:
                    self.goal = None
                    lobby.follow(me, victims[0].id)
        if me.following is not None:
            if me.kill_wait == 0 and len(victims) == 1 and random.random() > 0.02:
                return
            me.following = None
        # Someone has just gone down on their own.
        if self.went_down:
            tick, mound = self.went_down
            if lobby.tick_count - tick > 12:
                self.went_down = None
            elif me.kill_wait <= 8 and not self.fleeing and not victims and random.random() < 0.25:
                self.went_down = None
                self.visit(mound)
        self.sabotage(victims)
        if self.itching > 60 and not victims and not self.goal and not me.errand and not hunt.opened and not lobby.foe(me):
            self.visit(random.choice([k for k in BROTHERS if k != self.cell()]))
        self.delve()

    def sabotage(self, victims):
        lobby, me = self.crew.lobby, self.me
        if lobby.sabotage or lobby.sabotage_wait:
            return
        cell = self.cell()
        if cell in BROTHERS and len(victims) == 1 and me.kill_wait <= 10 and random.random() < 0.08:
            lobby.start_sabotage(me, "caveIn", cell)  # So that nobody walks in on them
        elif random.random() < 0.012:
            lobby.start_sabotage(me, random.choice(["lights", "caveIn", "restless"]), random.choice(list(BROTHERS)))

    def slip_away(self):
        """Out of the crypt before anyone comes, best of all by the passage"""
        lobby, me = self.crew.lobby, self.me
        if random.random() < 0.15:
            self.reacting = random.randint(4, 9)  # Stay and "find" it.
            return
        self.fleeing = 20
        cell = self.cell()
        if cell in BROTHERS:
            pair = next(p for p in lobby.hunt.place["joined"] if cell in p)
            other = pair[pair[0] == cell]
            if random.random() < 0.5:
                self.visit(other)
            else:
                self.set_off("look", random.choice(lobby.map.spawns))
        elif cell is None:
            self.visit(random.choice(list(BROTHERS)))

    # ----- In a meeting -----

    def cover(self, scene):
        """Where a PKer says they were: the truth, unless that is where the body was"""
        been = [room for room in self.been if room != scene]
        crypts = [f"{key}'s crypt" for key in BROTHERS if f"{key}'s crypt" != scene]
        return been[-1] if been else random.choice(crypts)

    def fought_alibi(self, room):
        """What they say they were up to in the crypts"""
        hunt = self.crew.lobby.hunt
        done = len(hunt.runners[self.me.id].beaten) if self.me.id in hunt.runners else 0
        where = room.removesuffix("'s crypt")
        if where in BROTHERS and random.random() < 0.6:
            count = {0: "", 1: " I've beaten one brother.", 2: " That's two brothers done.", 3: " I've only one left."}
            return f"I was in {room}.{count.get(done, ' My route is finished.')}"
        return None


def walk_between(hunt, tile, room):
    """The fewest steps from a tile to a room for anyone who can't use the passages.

    Being knocked out can put someone at the camp, or back on top of a mound,
    in no time, so those are given the benefit of the doubt.
    """
    game_map = hunt.map
    if room == "Camp" or "crypt" not in room and "mound" not in room:
        return 0
    cell = next((k for k in BROTHERS if game_map.room_at(*tile) == f"{k}'s crypt"), None)
    if room == f"{cell}'s crypt":
        return 0
    if cell is None and game_map.floor[tile[1]][tile[0]] in "tu":
        return 0
    start = tuple(hunt.place["brothers"][cell]["mound"]) if cell else tile
    mound = room.split("'")[0] + "'s mound"
    if game_map.room_at(*start) == mound:
        return 0
    steps = game_map.within_steps(start, 60)
    return min((n for spot, n in steps.items() if game_map.room_at(*spot) == mound), default=99)
