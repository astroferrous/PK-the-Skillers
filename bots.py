"""Players run by the server, for solo games and to fill up small ones.

A bot plays through the same actions as a person, and only goes by what its
character can see, what is said in chat and what everybody is told. PKer bots
know who the other PKers are, as people do.
"""

import random
import re
from collections import Counter, defaultdict

import boss
from barrows import BROTHERS
from delve import Delver, walk_between
from tasks import ACTIVITIES, TASKS

NAMES = ["Hans", "Aubury", "Zaff", "Oziach", "Duradel", "Nieve", "WOM", "Romeo", "Konar"]  # In the order of BOTS in characters.js
WORK = (26, 46)  # Ticks a task takes them
REST = (6, 34)  # and how long they look about between two
STROLL = 0.3  # How often they look around somewhere instead of working
GAP = 4  # Ticks between two lines of chat, so that people can read them
SOON = 40  # Ticks before a meeting that being alone with the victim looks bad
REPLIES = 3  # How often each defends themselves or answers in a meeting

DOING = {
    "cooking": "cooking", "mining": "mining", "prayer": "praying", "fishing": "fishing", "agility": "on the stones",
    "woodcutting": "chopping wood", "firemaking": "lighting a brazier", "smithing": "smithing", "herbs": "picking herbs",
    "potion": "mixing a potion", "attack": "hitting a dummy", "strength": "smashing boulders", "defence": "sparring",
    "hitpoints": "healing a patient", "ranged": "shooting targets", "magic": "casting spells",
    "runecraft": "making runes", "construction": "building", "thieving": "picking locks", "crafting": "stitching",
    "fletching": "fletching", "slayer": "slaying", "hunter": "hunting", "sailing": "sailing",
}  # fmt: skip


def apart(a, b):
    return max(abs(a[0] - b[0]), abs(a[1] - b[1]))


def the(room):
    if room in ("Ferox Enclave", "Callisto's den") or room.endswith(("'s crypt", "'s mound")):
        return room
    return "the " + (room.lower() if room in ("Camp", "Tunnels", "Chest room") else room)


def within(room):
    """As in "in the bank" """
    return ("on " if room.endswith("mound") else "at " if room == "Camp" else "in ") + the(room)


class Working:
    """Stands in for a task's window, as bots only need the time it takes."""

    def __init__(self, kind):
        self.kind = kind
        self.left = random.randint(*WORK)

    def click(self, choice):
        pass

    def tick(self):
        self.left -= 1

    @property
    def finished(self):
        return self.left <= 0

    def view(self):
        return {"kind": self.kind}


class Claim:
    """Something said about someone, by a bot or a person.

    kind: "kill" (saw them do it), "near" (saw them by the body), "sus", "clear",
    "lie" (caught in one) or "alibi" (where the speaker says they were).
    """

    def __init__(self, kind, speaker, target=None, room=None):
        self.kind, self.speaker, self.target, self.room = kind, speaker, target, room


class Bot(Delver):
    """What one bot remembers and means to do."""

    def __init__(self, crew, player):
        self.crew = crew
        self.me = player
        self.new_game()

    def new_game(self):
        self.suspicion = defaultdict(float)  # By player id
        self.known_dead = {p.id for p in self.crew.lobby.players.values() if not p.alive}
        self.new_round()

    def new_round(self):
        self.seen = defaultdict(list)  # Player id: [tick, tile, room], one for each room, latest last
        self.together = Counter()  # Ticks spent in sight of each player lately
        self.visible = set()
        self.company = {}  # Player id: who was near them when last seen
        self.ringing = False
        self.caught = set()  # Whose lies they have pointed out
        self.replies = REPLIES
        self.vote_in = None
        self.witnessed = None  # Who they saw kill someone
        self.freezer = None  # Who they saw cast ice barrage
        self.rest = random.randint(0, 8)
        self.spot = None  # The station they are going to or standing at
        self.kind = None
        self.pretending = 0  # Ticks left of looking busy
        self.last_room = None
        self.entered = 0  # When they came into it
        self.lied = {}  # Player id: where they really were
        self.last_work = None
        self.excuse = None  # Where a PKer will say they were
        self.reacting = None  # Ticks until they do something about a body
        self.fleeing = 0
        self.itching = 0  # Ticks the last PKer has been ready to kill
        self.duty = None  # What they are off to repair, and for which sabotage
        self.ignoring = None  # The sabotage they leave to others
        self.answer_in = None
        self.joining = None  # Whether they have gone to fight the boss
        self.fought = False
        self.dodged = None  # The breath or attack they have made up their mind about
        self.was_in = None
        self.new_delve()

    # ----- On the map -----

    def play(self):
        lobby, me = self.crew.lobby, self.me
        if me.alive:
            self.look()
        if not me.running and me.energy >= 45:
            lobby.set_running(me, True)
        if me.visitor:
            self.entertain()
            return
        if me.alive and self.handle_body():
            return
        if lobby.hunt:
            if me.alive and me.imposter:
                self.prowl()
            elif not me.imposter:
                self.delve()
        elif me.alive and me.imposter:
            self.hunt()
        elif me.imposter:
            return  # Dead PKers have nothing left to do.
        elif not (me.alive and (self.help_out() or self.fight())):
            self.work()

    def look(self):
        lobby, me = self.crew.lobby, self.me
        now = lobby.tick_count
        room = lobby.map.room_at(*me.tile)
        if room and room != self.last_room:
            self.last_room, self.entered = room, now
        if lobby.sabotage == "lights":
            self.entered = now  # They can't vouch for a room they could hardly see.
        before, sight = self.visible, lobby.sight(me)
        others = [p for p in lobby._living() if p is not me and p.tile in sight]
        below = lobby.hunt and lobby.hunt.below(me)
        if lobby.hunt:
            self.look_below(others)
        self.visible = {p.id for p in others}
        for p in others:
            self.together[p.id] = min(40, self.together[p.id] + 1)
            self.company[p.id] = {q.id for q in others if q is not p and apart(p.tile, q.tile) <= (12 if below else 5)}, now
            place = lobby.map.room_at(*p.tile)
            trail = self.seen[p.id]
            if trail and trail[-1][2] == place:
                trail[-1][:2] = now, p.tile
            else:
                trail.append([now, p.tile, place])
                del trail[:-6]
        for one in list(self.together):
            if one not in self.visible:
                self.together[one] -= 1
        if me.imposter:
            return
        for cast in lobby.casts:
            caster = next((p for p in others if p.id == cast.caster), None)
            if caster and self.freezer is None and (cast.x, cast.y) in sight:
                self.suspicion[caster.id] += 10  # Only PKers can.
                self.freezer = caster.id
        # Someone in sight a moment ago is now a body. Who is standing over it?
        for body in lobby.bodies:
            if body.id in before and not body.boss and (body.x, body.y) in sight and self.witnessed is None:
                close = [p for p in others if apart(p.tile, (body.x, body.y)) <= lobby.settings["killReach"] + 1]
                for p in close:
                    self.suspicion[p.id] += 10 if len(close) == 1 else 2
                if len(close) == 1:
                    self.witnessed = close[0].id

    def handle_body(self):
        lobby, me = self.crew.lobby, self.me
        sight = lobby.sight(me)
        body = next((b for b in lobby.bodies if not b.boss and (b.x, b.y) in sight), None)
        if body is None or (me.imposter and self.reacting is None):
            return False  # PKers only report when they have made up their mind to.
        if self.reacting is None:
            self.reacting = random.randint(1, 4)
        self.reacting -= 1
        if self.reacting > 0:
            return me.imposter is False
        if lobby.body_in_reach(me):
            lobby.report(me)
        elif not (me.errand and me.errand[0] == "report"):
            lobby.go_and_do(me, "report", body.x, body.y)
        return True

    def entertain(self):
        visitor = self.me.visitor
        if visitor.won is not None:
            return
        if self.answer_in is None:
            self.answer_in = random.randint(5, 12)
        self.answer_in -= 1
        if self.answer_in > 0:
            return
        choices = visitor.choices
        right = next((getattr(visitor, a) for a in ("offer", "wants", "odd") if hasattr(visitor, a)), None)
        right = right or ("royal frog" if "royal frog" in choices else choices[0])
        choice = choices.index(right) if random.random() < 0.85 else random.randrange(len(choices))
        self.crew.lobby.answer_visitor(self.me, choice)
        if visitor.won is not None:
            self.answer_in = None

    def head_for(self, action, spot):
        self.crew.lobby.go_and_do(self.me, action, *spot)

    def help_out(self):
        """Skillers put sabotages right, though not everyone bothers with the lights."""
        lobby, me = self.crew.lobby, self.me
        if not lobby.sabotage:
            self.duty = self.ignoring = None
            return False
        if self.ignoring == lobby.sabotage or me.id in lobby.repaired.values():
            return False
        left = [s for s in lobby.map.repairs[lobby.sabotage] if s not in lobby.repaired]
        if self.duty not in left:
            if self.duty is None and lobby.sabotage == "lights" and random.random() < 0.5:
                self.ignoring = "lights"
                return False
            # Mostly the nearest, but not all to the same one
            self.duty = min(left, key=lambda s: apart(s, me.tile) * random.uniform(0.6, 1.6))
        if lobby.repair_in_reach(me):
            lobby.repair(me)
        elif not me.errand:
            self.head_for("repair", self.duty)
        return True

    def fight(self):
        """Join in against the boss. Most skillers do, and PKers may, to blend in."""
        lobby, me, it = self.crew.lobby, self.me, self.crew.lobby.boss
        practice = lobby.phase == "lobby"
        if not it or it.ending:
            self.joining = None
            return False
        if self.joining is None:
            self.joining = practice or random.random() < (0.5 if me.imposter else 0.75)
        if it.attack and it.attack["ticks"] <= 3 and self.dodged is not it.attack:
            self.dodged = it.attack
            if me.prayer != it.attack["kind"] and random.random() < 0.8:
                lobby.pray(me, it.attack["kind"])
            if not practice and me.jad_hits == it.deadly - 1 and random.random() < 0.6:
                self.joining = me.fighting = False  # Too close for comfort
        if not self.joining or me.task:
            return False  # They finish what they are doing first.
        if it.in_breath(me.tile) and it.breath["ticks"] > 0 and self.dodged is not it.breath and not me.frozen:
            self.dodged = it.breath
            safe = [t for t in lobby.map.within_steps(me.tile, 4, it.tiles) if it.apart(t) <= 2 and not it.in_breath(t)]
            if safe and random.random() < 0.75:
                lobby.walk(me, *safe[0])
                return True
        venom = lambda t: any(apart(t, (c["x"], c["y"])) <= 1 for c in it.clouds)
        if venom(me.tile) and not me.frozen:
            if not me.path:
                safe = [t for t in lobby.map.within_steps(me.tile, 5, it.tiles) if not venom(t) and not it.in_breath(t)]
                if safe:
                    lobby.walk(me, *safe[0])
            return True
        chasing = [s for s in it.storms if s["on"] == me.id]
        if chasing and not me.frozen and min(apart(me.tile, (s["x"], s["y"])) for s in chasing) <= 3:
            if self.crew.lobby.tick_count % 2 and random.random() < 0.85:  # Round it, away from the wind
                far = lambda t: min(apart(t, (s["x"], s["y"])) for s in chasing)
                spots = [t for t in lobby.map.within_steps(me.tile, 4, it.tiles) if it.apart(t) <= boss.GIVE_UP - 1 and not it.in_breath(t)]
                if spots:
                    lobby.walk(me, *max(spots, key=far))
            return True
        if it.under:
            return True
        if lobby.boss_in_reach(me):
            if not me.fighting and not me.path:
                lobby.attack(me)
                self.fought = True
        elif not me.frozen and not (me.errand and me.errand[0] == "boss"):
            self.head_for("boss", it.tile)
        return True

    def work(self):
        lobby, me = self.crew.lobby, self.me
        if me.task:
            if not isinstance(me.task, Working):
                self.kind = me.task.view()["kind"]
                me.task = Working(self.kind)
                self.last_work = self.kind
            return
        if me.errand or me.path or me.frozen:
            return
        if self.rest > 0:
            self.rest -= 1
            return
        self.rest = random.randint(*REST)
        if me.alive and not me.bell_used and lobby.bell_wait == 0 and lobby.map.bell and not lobby.sabotage:
            if max([self.suspicion[p.id] for p in lobby._living()]) >= 2.2 and random.random() < 0.5:
                self.ringing = True
                self.head_for("bell", lobby.map.bell)
                return
        needed = [k for k in (lobby.next_part(me, task) for task in me.tasks) if k]
        if needed and random.random() > STROLL:
            self.go_to_station(random.choice(needed), "task")
        else:  # See what everyone is up to.
            self.go_to_station(random.choice(list(ACTIVITIES)), None)

    def go_to_station(self, kind, action):
        lobby, me = self.crew.lobby, self.me
        spots = lobby.map.stations[kind]
        self.kind = kind
        self.spot = min(spots, key=lambda s: apart(s, me.tile) * random.uniform(0.7, 1.4))
        # Nothing happens on arrival if there is nothing to do there.
        self.head_for(action or "task", self.spot)

    # ----- As a PKer -----

    def hunt(self):
        lobby, me = self.crew.lobby, self.me
        victims = [p for p in lobby._living() if p.id in self.visible and not p.imposter]
        crew = [p for p in lobby._living() if not p.imposter]
        last = len(lobby._living()) - len(crew) == 1  # Nobody else will do it.
        desperate = last and len(crew) <= 4
        # The longer they wait for the perfect moment, the less perfect it has to be.
        self.itching = self.itching + 1 if last and me.kill_wait == 0 else 0
        bold = (2.5 if last else 1) * min(4, 1 + self.itching / 80)
        wins = 2 * (len(lobby._living()) - len(crew)) >= len(lobby._living()) - 1  # One more kill is all it takes.
        company = 2 if desperate or self.itching > 100 else 1  # How many they will tag along with
        if self.fleeing > 0:
            self.fleeing -= 1
        elif me.kill_wait == 0:
            target = lobby.kill_target(me)
            if target:
                watching = len(victims) - 1
                if random.random() < bold * (0.18 if watching == 0 or wins else 0.015 if watching == 1 else 0.001):
                    prize = any(p.id == me.bounty for p in lobby.kill_targets(me))
                    lobby.kill(me, me.bounty if prize else None)
                    if lobby.phase == "play":
                        self.get_away()
                    return
            # One skiller on their own, just out of reach, can be held there.
            ready = not me.freeze_used and me.freeze_wait == 0
            if ready and not target and len(victims) == 1 and lobby.freeze_targets(me) and random.random() < 0.15:
                lobby.freeze(me)
                lobby.follow(me, victims[0].id)
                self.pretending = 0
            if 1 <= len(victims) <= company and me.following is None and random.random() < bold * 0.12:
                lobby.follow(me, min(victims, key=lambda p: apart(p.tile, me.tile)).id)
                self.pretending = 0
        if me.following is not None:
            if me.kill_wait > 0 or not 1 <= len(victims) <= company or random.random() < 0.02:
                me.following = None
            else:
                return
        if lobby.sabotage is None and lobby.sabotage_wait == 0 and random.random() < 0.012:
            kind = random.choice(["lights", "lights", "dragon", "teleblock", "events"])
            lobby.start_sabotage(me, kind, random.choice(list(lobby.map.doors)))
        if not desperate and self.fight():
            return
        if me.errand or me.path:
            return
        if self.itching and not victims and (desperate or self.itching > 100):
            self.search()
            return
        if self.pretending > 0:
            self.pretending -= 1
            return
        self.pretending = random.randint(*WORK) if random.random() < 0.7 else random.randint(*REST)
        parts = [part for task in me.tasks for part in TASKS[task]]
        if self.kind:
            self.excuse, self.last_work = lobby.map.room_at(*self.spot) or self.excuse, self.kind
        self.go_to_station(random.choice(parts), None)

    def search(self):
        """Go looking for skillers, starting with where one was last seen."""
        lobby, me = self.crew.lobby, self.me
        self.pretending = 0
        trails = [self.seen[p.id][-1] for p in lobby._living() if not p.imposter and self.seen[p.id]]
        fresh = [t for t in trails if lobby.tick_count - t[0] < 100 and apart(t[1], me.tile) > 4]
        if fresh and random.random() < 0.7:
            spot = max(fresh, key=lambda t: t[0])[1]
            stations = lobby.map.stations
            self.go_to_station(min(stations, key=lambda k: min(apart(s, spot) for s in stations[k])), None)
        else:
            self.go_to_station(random.choice(list(ACTIVITIES)), None)

    def get_away(self):
        lobby, me = self.crew.lobby, self.me
        if random.random() < 0.15:
            self.reacting = random.randint(4, 9)  # Stay and "find" it.
            return
        self.fleeing = 20
        self.pretending = 0
        doors = [d for d in lobby.map.trapdoors if apart(d, me.tile) <= 6]
        if doors:
            self.head_for("trapdoor", min(doors, key=lambda d: apart(d, me.tile)))
            return
        kinds = list(ACTIVITIES)
        far = max(random.sample(kinds, 4), key=lambda k: apart(lobby.map.stations[k][0], me.tile))
        self.go_to_station(far, None)

    # ----- In a meeting -----

    def where(self):
        """The room they say they were in."""
        if not self.me.imposter:
            return self.last_room
        if self.excuse is None or self.excuse == self.crew.scene_of:
            if self.crew.lobby.hunt:
                self.excuse = self.cover(self.crew.found_in)
                return self.excuse
            rooms = {self.crew.lobby.map.room_at(*s) for spots in self.crew.lobby.map.stations.values() for s in spots}
            self.excuse = random.choice(sorted(r for r in rooms if r and r != self.crew.scene_of))
        return self.excuse

    def alibi(self):
        room = self.where()
        if room is None:
            return "I was out on the paths, I hadn't got far."
        said = self.crew.lobby.hunt and self.fought_alibi(room)
        if said:
            return said
        if self.fought and random.random() < 0.6:
            return f"I fought the King Black Dragon, then I was {within(room)}."
        if self.last_work and random.random() < 0.6:
            return f"I was {within(room)}. Last task was {DOING[self.last_work]}."
        return random.choice([f"I was {within(room)}.", f"I was over at {the(room)}."])

    def opening(self):
        """What to say when a meeting starts, with how urgent it is."""
        crew, me = self.crew, self.me
        name = crew.name
        lines = []
        if me.imposter:
            targets = [p for p in crew.living() if not p.imposter]
            recent = [p for p in targets if self.seen[p.id]]
            if targets and crew.victim and random.random() < 0.08:
                p = random.choice(recent or targets)
                lines.append((3, f"It's {p.name}! I saw them kill {crew.victim}!", Claim("kill", me.id, p.id)))
            elif recent and random.random() < 0.4:
                p = random.choice(recent)
                lines.append((6, f"{p.name} was acting strange, I'd watch them.", Claim("sus", me.id, p.id)))
        elif self.witnessed in {p.id for p in crew.living()}:
            text = f"It's {name(self.witnessed)}! I saw them kill {crew.victim or 'someone'}!"
            lines.append((1, text, Claim("kill", me.id, self.witnessed)))
        elif self.freezer in {p.id for p in crew.living()}:
            lines.append((1, f"It's {name(self.freezer)}! I saw them cast ice barrage!", Claim("kill", me.id, self.freezer)))
        elif self.passage_user in {p.id for p in crew.living()}:
            lines.append((1, f"It's {name(self.passage_user)}! I saw them use a secret passage!", Claim("kill", me.id, self.passage_user)))
        elif crew.last_with(self):
            p = crew.last_with(self)
            lines.append((3, f"Last time I saw {crew.victim}, {p.name} was with them.", Claim("near", me.id, p.id)))
        elif self.ringing and me.bell_used and self.suspect():
            who = self.suspect()
            lines.append((2, f"I rang it. I don't trust {name(who)}.", Claim("sus", me.id, who)))
        if crew.finder == me.id and crew.victim:
            where = within(crew.found_in) if crew.found_in else "out on the paths"
            lines.append((2, f"{crew.victim} was dead {where}.", Claim("scene", me.id, room=crew.found_in)))
        elif random.random() < (0.55 if me.imposter else 0.8):
            lines.append((7, self.alibi, Claim("alibi", me.id, room=self.where())))
        if not me.imposter:
            friend = next((p.id for p in crew.living() if self.together[p.id] >= 25 and self.suspicion[p.id] < 1), None)
            if friend:
                if random.random() < 0.5:
                    lines.append((6, f"{name(friend)} was with me, they're fine.", Claim("clear", me.id, friend)))
        return lines

    def look_back(self):
        """Weigh up what they saw this round, going by who turns out to be dead.

        A PKer strikes when nobody else is there. So whoever was alone with a
        victim moments before is suspect, but having been seen with them long
        before, or with others, is if anything a good sign.
        """
        lobby, me = self.crew.lobby, self.me
        dead = {p.id for p in lobby.players.values() if not p.alive}
        news, self.known_dead = dead - self.known_dead, dead
        living = {p.id for p in self.crew.living() if p is not me}
        for i in living:
            if self.together[i] >= 15:  # They had their chance.
                self.suspicion[i] -= 1.2
        for victim in news:
            near, tick = self.company.get(victim, ((), 0))
            near = living & set(near)
            recent = lobby.tick_count - tick < SOON
            for i in near:
                self.suspicion[i] += 1.4 if len(near) == 1 and recent else -0.4

    def learn_scene(self, room):
        """Now they know where the body was, who did they see there?"""
        crew, me = self.crew, self.me
        now = crew.lobby.tick_count - crew.meeting_ticks
        for p in crew.living():
            if p is me or me.imposter and p.imposter:
                continue
            for tick, _, place in self.seen[p.id]:
                if place == room and now - tick < 60:
                    if not me.imposter:
                        self.suspicion[p.id] += 0.8
                    if self.witnessed is None and random.random() < 0.7:
                        text = f"I saw {p.name} {within(room)} not long before."
                        crew.queue(self, 4, text, Claim("near", me.id, p.id, room))
                    break

    def hear(self, claim):
        """Weigh up what somebody else said."""
        crew, me = self.crew, self.me
        speaker, target = claim.speaker, claim.target
        doubt = max(0.2, 1 - max(0, self.suspicion[speaker]) * 0.2)
        if target == me.id:
            if claim.kind in ("kill", "near", "sus", "lie"):
                self.suspicion[speaker] += 1.6 if claim.kind == "kill" else 0.4
                self.defend(claim)
            return
        if claim.kind in ("kill", "near", "sus", "lie"):
            weight = {"kill": 3.2, "near": 0.4, "sus": 0.5, "lie": 1.8}[claim.kind]
            self.suspicion[target] += weight * doubt * random.uniform(0.6, 1.1)
        elif claim.kind == "clear":
            self.suspicion[target] -= 0.7 * doubt
        elif claim.kind == "alibi" and claim.room:
            self.check_alibi(claim)

    def check_alibi(self, claim):
        """Catch someone who can't have been where they say."""
        crew, lobby = self.crew, self.crew.lobby
        now = lobby.tick_count - crew.meeting_ticks
        trail = self.seen[claim.speaker]
        if self.me.imposter or claim.speaker in self.caught or any(place == claim.room for _, _, place in trail):
            return
        name = crew.name(claim.speaker)
        text = None
        if self.last_room == claim.room == lobby.map.room_at(*self.me.tile) and now - self.entered > 50:
            text = f"I've been {within(claim.room)} for a while, and {name} wasn't there."
            self.lied[claim.speaker] = f"They weren't {within(claim.room)}. I was there."
        elif trail:
            tick, tile, place = trail[-1]
            # Not even running could have got them there since.
            if place and crew.way_to(tile, claim.room) > 2 * (now - tick) + 2:
                text = f"{name} says {the(claim.room)}, but I just saw them {within(place)}."
                self.lied[claim.speaker] = f"They said {the(claim.room)}, but I saw them {within(place)}."
        if text:
            self.caught.add(claim.speaker)
            self.suspicion[claim.speaker] += 2.4
            crew.queue(self, 3, text, Claim("lie", self.me.id, claim.speaker))

    def defend(self, claim):
        if self.replies <= 0:
            return
        self.replies -= 1
        accuser = self.crew.name(claim.speaker)
        if claim.kind == "kill":
            text = random.choice([f"{accuser} is lying! It wasn't me.", f"No I didn't! Maybe it's you, {accuser}."])
            said = Claim("sus", self.me.id, claim.speaker)
        elif self.crew.finder == self.me.id:
            text, said = f"I'm the one who found it, {accuser}!", None
        else:
            text, said = f"Wasn't me, {accuser}. {self.alibi()}", Claim("alibi", self.me.id, room=self.where())
        self.crew.queue(self, 3, text, said)

    def suspect(self):
        """Who they would vote for, or None if nobody stands out."""
        crew, me = self.crew, self.me
        living = [p for p in crew.living() if p is not me]
        if me.imposter:
            # Go along with whatever the others already believe.
            blamed = Counter(c.target for c in crew.claims if c.target and c.kind != "clear")
            blamed = [(n, i) for i, n in blamed.items() if any(p.id == i for p in living)]
            if not blamed:
                return None
            n, i = max(blamed)
            mate = crew.lobby.players[i].imposter
            return i if n >= (3 if mate else 1) else None
        if not living:
            return None
        worst = max(living, key=lambda p: self.suspicion[p.id] + random.uniform(0, 0.2))
        # When the next kills would lose the game, a guess is better than nothing.
        enough = -9 if crew.last_chance() else 1.2
        return worst.id if self.suspicion[worst.id] >= enough else None

    def reason(self, suspect):
        said = [c for c in self.crew.claims if c.target == suspect and c.kind != "clear" and c.speaker != self.me.id]
        if self.witnessed == suspect:
            return "I saw them do it!"
        if self.freezer == suspect:
            return "I saw them cast ice barrage!"
        if self.passage_user == suspect:
            return "I saw them use a secret passage!"
        if suspect in self.lied:
            return self.lied[suspect]
        for _, _, place in reversed(self.seen[suspect]):
            if place and place == self.crew.scene_of:
                return f"I saw them {within(place)}, where the body was."
        if said:
            return f"Because of what {self.crew.name(said[-1].speaker)} said."
        return "Just a feeling."


class Crew:
    """All of a lobby's bots, and what they have heard in the meeting."""

    def __init__(self, lobby):
        self.lobby = lobby
        self.phase = None
        self.thrown = set()  # Whose side everyone has been told
        self.forget_meeting()

    def forget_meeting(self):
        self.lines = []  # Waiting to be said: (urgency, order, bot, text, claim)
        self.claims = []
        self.quiet = 0
        self.meeting_ticks = 0
        self.victim_id = self.victim = self.finder = self.found_in = self.scene_of = None
        self.asked = False
        self.questioned = set()
        self.hush = 0  # When they may ask questions again after someone spoke
        self.named_names = False
        self.skips = 0

    def bots(self):
        return [p.bot for p in list(self.lobby.players.values()) if p.bot]

    def living(self):
        return self.lobby._living()

    def name(self, player_id):
        p = self.lobby.players.get(player_id)
        return p.name if p else "someone"

    def last_with(self, bot):
        """The one living player this bot last saw near the victim, if there was just one."""
        company, tick = bot.company.get(self.victim_id, ((), 0))
        if len(company) == 1 and self.lobby.tick_count - tick < SOON:
            p = self.lobby.players.get(next(iter(company)))
            return p if p and p.alive and p is not bot.me else None

    def last_chance(self):
        """Whether one more kill by each PKer left would win it for them.

        Everyone can work this out from the settings and from who was thrown out.
        """
        pkers = sum(p.imposter and (p.alive or p.id not in self.thrown) for p in self.lobby.players.values())
        return len(self.living()) <= 3 * pkers

    def way_to(self, tile, room):
        """The fewest steps from a tile to anywhere in a room."""
        if self.lobby.hunt:
            return walk_between(self.lobby.hunt, tile, room)
        steps = self.lobby.map.within_steps(tile, 60)
        return min((n for spot, n in steps.items() if self.lobby.map.room_at(*spot) == room), default=99)

    def question(self):
        """A skiller asks someone who has not said where they were."""
        said = {c.speaker for c in self.claims if c.kind == "alibi"} | self.questioned | {self.finder}
        silent = [p for p in self.living() if p.id not in said]
        asking = [b for b in self.bots() if b.me.alive and not b.me.imposter]
        if not silent or not asking:
            return
        target = random.choice(silent)
        self.questioned.add(target.id)
        asker = random.choice([b for b in asking if b.me is not target] or [None])
        if asker is None:
            return
        self.queue(asker, 5, random.choice([f"Where were you, {target.name}?", f"{target.name}, where were you?"]))
        if target.bot:
            self.reply(target.bot, target.bot.alibi, Claim("alibi", target.id, room=target.bot.where()), 6)

    def name_names(self):
        """As voting opens, the skillers who are surest say who they are voting for."""
        sure = [b for b in self.bots() if b.me.alive and not b.me.imposter and b.suspect()]
        sure.sort(key=lambda b: -b.suspicion[b.suspect()])
        for bot in sure[:3]:
            suspect = bot.suspect()
            text = f"I'm voting {self.name(suspect)}. {bot.reason(suspect)}"
            self.queue(bot, 2, text, Claim("sus", bot.me.id, suspect))

    # ----- Every tick -----

    def tick(self):
        lobby, bots = self.lobby, self.bots()
        if not bots:
            return
        if lobby.phase != self.phase:
            before, self.phase = self.phase, lobby.phase
            if lobby.phase == "play":
                if before in (None, "lobby"):
                    self.thrown = set()
                for bot in bots:
                    bot.new_game() if before in (None, "lobby") else bot.new_round()
            elif lobby.phase == "meeting":
                self.start_meeting(bots)
            elif lobby.phase == "result":
                self.lines = []
            elif lobby.phase == "over":
                self.lines = []
                for bot in random.sample(bots, min(2, len(bots))):
                    self.queue(bot, 9, random.choice(["gg", "Good game!", "gg, again?", "Well played."]))
        if lobby.phase == "play":
            for bot in random.sample(bots, len(bots)):
                if lobby.phase != "play":
                    break  # One of them just found a body.
                lobby.arena.think(bot.me) if lobby.arena else bot.play()
        elif lobby.phase == "lobby":
            for bot in bots:
                bot.fight()  # If the host has brought something in for practice
        elif lobby.phase == "meeting":
            self.meeting_ticks += 1
            self.talk()
            self.vote(bots)
        else:
            self.talk()

    def start_meeting(self, bots):
        self.forget_meeting()
        found = self.lobby.found
        if found:
            finder, body = found
            self.finder, self.victim, self.victim_id = finder, body.name, body.id
            self.found_in = self.lobby.map.room_at(body.x, body.y)
        self.quiet = 3
        for bot in bots:
            if bot.me.alive:
                if not bot.me.imposter:
                    bot.look_back()
                for urgency, text, claim in bot.opening():
                    self.queue(bot, urgency, text, claim)

    def talk(self):
        """One line at a time, the most important first."""
        self.quiet -= 1
        if self.quiet > 0:
            return
        finder = self.lobby.players.get(self.finder)
        if self.lobby.phase == "meeting" and finder and not finder.bot and not self.scene_of and not self.asked and self.meeting_ticks > 14:
            self.asked = True
            asking = [bot for bot in self.bots() if bot.me.alive]
            if asking:
                self.queue(random.choice(asking), 2, f"Where was the body, {finder.name}?")
        if self.lobby.phase == "meeting" and not self.lobby.voting and not self.lines and self.meeting_ticks > self.hush:
            self.question()
        while self.lines:
            line = min(self.lines, key=lambda line: line[:2])
            self.lines.remove(line)
            _, _, bot, text, claim = line
            if bot.me.id not in self.lobby.players or (self.lobby.phase == "meeting" and not bot.me.alive):
                continue
            self.quiet = GAP + random.randint(0, 2)
            self.lobby.chat(bot.me, text() if callable(text) else text)
            if claim:
                self.publish(claim)
            return

    def queue(self, bot, urgency, text, claim=None):
        self.lines.append((urgency, random.random(), bot, text, claim))

    def publish(self, claim):
        if claim.kind == "scene":
            self.learn_scene(claim.room)
            return
        self.claims.append(claim)
        for bot in self.bots():
            if bot.me.alive and bot.me.id != claim.speaker:
                bot.hear(claim)

    def learn_scene(self, room):
        if room and self.scene_of is None:
            self.scene_of = room
            for bot in self.bots():
                if bot.me.alive:
                    bot.learn_scene(room)

    def vote(self, bots):
        lobby = self.lobby
        if not lobby.voting:
            return
        if not self.named_names:
            self.named_names = True
            self.name_names()
        for bot in bots:
            me = bot.me
            if not me.alive or me.id in lobby.votes or lobby.phase != "meeting":
                continue
            if bot.vote_in is None:
                bot.vote_in = random.randint(8, 26)
                if not me.imposter:  # They hear the others out, if there is time.
                    bot.vote_in = max(1, min(bot.vote_in + 12, lobby.timer - random.randint(3, 8)))
            bot.vote_in -= 1
            if bot.vote_in <= 0:
                choice = bot.suspect()
                if choice and self.skips and random.random() < 0.25 * self.skips and bot.suspicion[choice] < 3:
                    choice = None
                lobby.vote(me, choice)

    def verdict(self, out):
        """Someone was thrown out, and everyone saw what they were."""
        self.thrown.add(out.id)
        for bot in self.bots():
            for i in bot.suspicion:
                bot.suspicion[i] *= 0.6
            for claim in self.claims:
                if claim.target == out.id and claim.speaker != bot.me.id and claim.kind in ("kill", "sus", "lie"):
                    strong = 3 if claim.kind == "kill" else 0.8
                    bot.suspicion[claim.speaker] += -strong if out.imposter else strong

    # ----- Understanding people -----

    def heard(self, speaker, text):
        """A person said something. Bots pick up names, rooms and a few key words."""
        lobby = self.lobby
        said = text.lower()
        has = lambda pattern: re.search(rf"\b(?:{pattern})\b", said)
        bots = [bot for bot in self.bots() if bot.me.alive or lobby.phase != "meeting"]
        if not bots:
            return
        named = self.named(said, speaker)
        asked = [p.bot for p in named if p.bot]
        if lobby.phase != "meeting":
            if has("hi|hello|hey|yo|sup") and random.random() < 0.9:
                self.queue(random.choice(asked or bots), 5, random.choice([f"Hi {speaker.name}!", "Hello!", "Hey."]))
            elif has("gg|wp"):
                self.queue(random.choice(asked or bots), 5, random.choice(["gg", "gg wp"]))
            elif asked:
                self.queue(asked[0], 5, "I'm a bot, so I don't follow much. Ask me things in meetings!")
            return
        self.hush = self.meeting_ticks + 12
        if speaker.id == self.finder and not self.scene_of:
            self.learn_scene(self.room_in(said))
        if has("where|wya"):
            if has("body|dead|died|found|killed"):
                finder = lobby.players.get(self.finder)
                if finder and finder.bot and finder.alive:
                    where = within(self.found_in).capitalize()[:3] + within(self.found_in)[3:] + "." if self.found_in else "Out on the paths."
                    self.queue(finder.bot, 1, where, Claim("scene", finder.id, room=self.found_in))
                return
            for bot in asked or random.sample(bots, min(3, len(bots))):
                self.reply(bot, bot.alibi, Claim("alibi", bot.me.id, room=bot.where()))
        elif has("why"):
            for bot in (asked or random.sample(bots, 1))[:1]:
                suspect = bot.suspect()
                if suspect:
                    self.reply(bot, f"I think it's {self.name(suspect)}. {bot.reason(suspect)}")
                else:
                    self.reply(bot, "I don't have anyone in mind.")
        elif has("who|anyone|sus of") and not (named and has("saw|seen") and "?" not in said):
            for bot in asked or random.sample(bots, min(2, len(bots))):
                suspect = bot.suspect()
                if suspect:
                    text = f"{self.name(suspect)}. {bot.reason(suspect)}"
                    self.reply(bot, text, Claim("sus", bot.me.id, suspect))
                else:
                    self.reply(bot, random.choice(["No idea yet.", "I didn't see anything.", "Not sure. Skip?"]))
        elif has("skip"):
            self.skips += 1
        elif named:
            target = named[0]
            if "?" in said and target.bot and not has("sus|pker|killer|imposter"):
                self.reply(target.bot, target.bot.alibi, Claim("alibi", target.id, room=target.bot.where()))
            elif has("not|isn't|isnt|wasn't|wasnt|clear|safe|innocent|fine|good|with me|trust"):
                self.publish(Claim("clear", speaker.id, target.id))
            elif has("froze|freeze|frozen|barrage|barraged") or (self.lobby.hunt and has("passage|passages|slab")):
                self.publish(Claim("kill", speaker.id, target.id))
            elif has("saw|seen|watched|caught") and has("kill|killed|kills|killing|murder|stab|stabbed"):
                self.publish(Claim("kill", speaker.id, target.id))
            elif self.room_in(said) and has("saw|seen|was|in|at|near"):
                near = self.room_in(said) == self.scene_of
                self.publish(Claim("near" if near else "clear", speaker.id, target.id, self.room_in(said)))
            elif has("sus|kill|killed|killer|did it|pker|pk|imposter|impostor|vote|its|it's|it was|lying|liar|lied|guilty|out"):
                self.publish(Claim("sus", speaker.id, target.id))
            elif target.bot:
                self.reply(target.bot, "Ask me where I was, or who I suspect.")
        elif self.room_in(said) and has("i|me|i'm|im"):
            self.publish(Claim("alibi", speaker.id, room=self.room_in(said)))

    def reply(self, bot, text, claim=None, urgency=2):
        if bot.replies > 0:
            bot.replies -= 1
            self.queue(bot, urgency, text, claim)

    def named(self, said, speaker):
        """Living players mentioned, in order. Part of a longer name will do."""
        found = []
        for p in self.living() if self.lobby.phase == "meeting" else self.lobby.players.values():
            if p is speaker:
                continue
            for name in (p.name.lower(), p.name.lower().split()[0]):
                match = re.search(rf"(?<![\w-]){re.escape(name)}(?![\w-])", said) if len(name) > 1 else None
                if match:
                    found.append((match.start(), p.id, p))
                    break
        return [p for _, _, p in sorted(found, key=lambda f: f[:2])]

    def room_in(self, said):
        """The room mentioned, even by its last word, as in "the mine"."""
        rooms = [room["name"] for room in self.lobby.map.data.get("rooms", [])]
        plain = lambda text: text.lower().replace("'", "")
        for room in sorted(rooms, key=len, reverse=True):
            if plain(room) in plain(said):
                return room
        words = set(re.findall(r"\w+", plain(said)))
        if self.lobby.hunt:
            for key in BROTHERS:  # "Torag's" is his crypt, unless they say the mound.
                if {key.lower(), key.lower() + "s"} & words:
                    return f"{key}'s " + ("mound" if "mound" in words else "crypt")
            if {"tunnel", "tunnels", "maze"} & words:
                return "Tunnels"
        ends = Counter(plain(room).split()[-1] for room in rooms)
        firsts = Counter(plain(room).split()[0] for room in rooms)
        for room in rooms:
            first, *_, last = plain(room).split() * 2
            if (ends[last] == 1 and last in words) or (firsts[first] == 1 and len(first) > 3 and first in words):
                return room
        return None
