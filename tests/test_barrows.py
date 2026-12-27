import json
import random
import re
import sys
from collections import deque
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import barrows
import game
import server
from barrows import BROTHERS, FULL, HEALTH, Race
from game import GameError, Lobby, apart

MAP = next(m for m in game.MAPS if m.barrows)
NUMBER = game.MAPS.index(MAP)
PLACE = MAP.barrows
STATIC = Path(__file__).parents[1] / "static"


def waiting(count=1):
    lobby = Lobby("TEST", MAP)
    lobby.settings["map"] = NUMBER
    return lobby, [lobby.join(f"P{i}") for i in range(count)]


def racing(count=1, tunnel="Karil"):
    lobby, players = waiting(count)
    lobby.start(players[0])
    for runner in lobby.race.runners.values():
        runner.tunnel = tunnel
    return lobby, players


def view(lobby, player):
    return lobby.state_for(player)["race"]


def solve(lobby, player):
    """Answer the door they are at, if there is one."""
    runner = lobby.crypts.runners.get(player.id)
    puzzle = runner and runner.puzzle
    if puzzle and not puzzle.wait:
        lobby.answer_door(player, puzzle.answer)


def go(lobby, player, action, tile, limit=200):
    """Walk up to something and do it, as a click on it would."""
    lobby.go_and_do(player, action, *tile)
    for _ in range(limit):
        lobby.tick()
        solve(lobby, player)
        if player.errand is None and player.goal is None and not player.path and not player.steps:
            return
    raise AssertionError(f"never got to {action} at {tile}, stood at {player.tile}")


def win_fight(lobby, player, prays=True):
    runner = lobby.crypts.runners[player.id]
    for _ in range(400):
        if runner.foe is None:
            return
        if prays and player.prayer != BROTHERS[runner.foe.key]["style"]:
            lobby.pray(player, BROTHERS[runner.foe.key]["style"])
        lobby.tick()
    raise AssertionError("the fight never ended")


def do_crypt(lobby, player, key):
    here = PLACE["brothers"][key]
    go(lobby, player, "dig", here["mound"])
    assert lobby.crypts.crypt(player) == key
    go(lobby, player, "search", here["coffin"][0])
    win_fight(lobby, player)
    if not lobby.crypts.runners[player.id].inside:
        go(lobby, player, "climb", here["stairs"])
        assert lobby.crypts.mound(player.tile) == key


def into_tunnels(lobby, player):
    for key in [*[k for k in BROTHERS if k != "Karil"], "Karil"]:
        do_crypt(lobby, player, key)
    assert lobby.race.runners[player.id].inside and player.tile == lobby.race.entry


# ----- The map -----


def reachable(start):
    return set(MAP.within_steps(tuple(start), 9999))


def test_every_part_of_the_map_is_closed_off_from_the_rest():
    parts = [reachable(MAP.spawns[0]), *(reachable(b["land"]) for b in PLACE["brothers"].values()), reachable(PLACE["ring"][0])]
    assert sum(map(len, parts)) == len(set().union(*parts))
    everything = {(x, y) for y in range(MAP.height) for x in range(MAP.width) if MAP.is_open(x, y)}
    assert len(everything - set().union(*parts)) <= 4  # Nothing to speak of is cut off
    for part, (left, top, wide, high) in zip(parts, PLACE["areas"]):
        assert all(left < x < left + wide - 1 and top < y < top + high - 1 for x, y in part)
    assert set(MAP.spawns) <= parts[0] and len(set(MAP.spawns)) == 10


def test_everything_can_be_got_to():
    race = Lobby("TEST", MAP).race
    surface = reachable(MAP.spawns[0])
    for key, here in PLACE["brothers"].items():
        assert tuple(here["mound"]) in surface and race.mound(here["mound"]) == key
        crypt = reachable(here["land"])
        assert tuple(here["rise"]) in crypt and MAP.room_at(*here["land"]) == f"{key}'s crypt"
        for thing in [here["stairs"], *here["coffin"]]:
            assert any(apart(thing, tile) <= 1 for tile in crypt)
    tunnels = reachable(PLACE["ring"][0])
    assert {tuple(t) for t in PLACE["ring"]} | {tuple(PLACE["rise"])} <= tunnels
    assert all(any(apart(thing, tile) <= 1 for tile in tunnels) for thing in PLACE["chest"])


def test_the_maze_always_has_exactly_one_way_through_and_never_a_short_one():
    lobby, _ = waiting()
    chest = tuple(PLACE["rise"])
    lengths, corners = set(), set()
    for _ in range(300):
        lobby.race.lock()
        path = MAP.find_path(lobby.race.entry, chest, lobby.race.locked)
        assert path[-1] == chest
        rooms = [MAP.room_at(*tile) for tile in path]
        doors = sum(tuple(t) in path for door in PLACE["doors"] + PLACE["inner"] for t in door)
        lengths.add(doors)
        corners.add(lobby.race.entry)
        assert len(rooms) > 40
        # Shut any door on the way and there is no other.
        for door in PLACE["doors"] + PLACE["inner"]:
            if any(tuple(t) in path for t in door):
                blocked = lobby.race.locked | {tuple(t) for t in door}
                assert MAP.find_path(lobby.race.entry, chest, blocked)[-1:] != [chest]
    assert lengths == {4, 6} and len(corners) == 4


def test_the_page_can_draw_and_sound_all_of_it():
    art = (STATIC / "mapart.js").read_text(encoding="utf-8")
    sounds = (STATIC / "sounds.js").read_text(encoding="utf-8")
    surfaces = "".join(re.findall(r'^  [A-Z][a-z]+: "(.*?)",$', sounds, re.M))
    floors = re.findall(r'^  "?(.)"?: \["#', art, re.M)
    assert set("".join(MAP.floor)) <= set(floors)
    assert {MAP.floor[y][x] for y in range(MAP.height) for x in range(MAP.width) if MAP.is_open(x, y)} <= set(surfaces)
    for kind in set("".join(MAP.objects)) - set(" #"):
        assert re.search(rf'^  "?{re.escape(kind)}"?[(:]', art, re.M), kind
    script = (STATIC / "barrows.js").read_text(encoding="utf-8")
    assert all(re.search(rf"^  {key}: \{{", script, re.M) for key in BROTHERS)


# ----- The lobby -----


def test_bots_cannot_race():
    lobby, (host, friend) = waiting(2)
    with pytest.raises(GameError, match="Bots"):
        lobby.add_bot(host)
    lobby.change_setting(host, "map", 0)
    assert lobby.race is None
    for _ in range(3):
        lobby.add_bot(host)
    assert len(lobby.players) == 5
    lobby.change_setting(host, "map", NUMBER)
    assert list(lobby.players.values()) == [host, friend]
    assert any("bots" in line["text"] for line in host.inbox)
    lobby.start(host)
    assert lobby.phase == "play"


def test_you_can_look_around_the_crypts_before_the_race_but_not_start_it():
    lobby, (host, _) = waiting(2)
    go(lobby, host, "dig", PLACE["brothers"]["Ahrim"]["mound"])
    assert lobby.race.crypt(host) == "Ahrim"
    go(lobby, host, "search", PLACE["brothers"]["Ahrim"]["coffin"][0])
    assert view(lobby, host)["foes"] == [] and view(lobby, host)["you"] is None
    lobby.start(host)
    assert host.tile in MAP.spawns


def test_there_are_no_roles_tasks_or_group_events():
    lobby, players = racing(8)
    lobby.settings["boss"] = 1
    for _ in range(60):
        lobby.tick()
    assert not any(p.imposter or p.tasks for p in players) and lobby.boss is None and lobby.phase == "play"
    state = lobby.state_for(players[0])
    assert state["taskBar"] is None and state["you"]["targets"] == [] and state["teleblock"] is None
    lobby.chat(players[0], "good luck")
    assert any(line["text"] == "good luck" for line in players[1].inbox)


# ----- The race -----


@pytest.mark.parametrize("seed", range(6))
def test_a_race_from_start_to_finish(seed):
    random.seed(seed)
    lobby, (a, b) = racing(2)
    into_tunnels(lobby, a)
    go(lobby, a, "open", PLACE["chest"][0], 400)  # Which finds the way round the locked doors
    runner = lobby.race.runners[a.id]
    assert runner.foe.key == "Karil" and lobby.phase == "play"
    win_fight(lobby, a)
    assert sorted(runner.beaten) == sorted(BROTHERS)
    go(lobby, a, "open", PLACE["chest"][0])
    assert lobby.phase == "over" and lobby.winner == a.id
    assert [p for p in lobby.players.values() if server.progress.may_wield(p.skills, "gloves", "barrowsgloves")] == [a]
    state = lobby.state_for(b)
    assert a.name in state["winReason"]
    rows = {row["id"]: row for row in state["summary"]["players"]}
    assert rows[a.id]["beaten"] == 6 and rows[b.id]["beaten"] == 0
    # Winning counts, for the gloves, and so does each brother, for his gear. Nothing else does.
    won = server.progress.none()
    won[server.progress.WINS + server.progress.STATS.index("raceWins")] = 1
    for key in BROTHERS:
        won[server.progress.index_of(f"{key.lower()}Kills")] = 1
    assert a.skills == won and b.skills == server.progress.none()
    lobby.play_again(a)
    assert lobby.phase == "lobby" and lobby.race.runners == {}
    lobby.start(a)
    assert lobby.race.runners[a.id].beaten == []


def test_the_tunnel_stays_shut_until_the_other_five_are_beaten():
    lobby, (a,) = racing()
    do_crypt(lobby, a, "Karil")
    runner = lobby.race.runners[a.id]
    assert runner.found and not runner.inside and runner.foe is None
    assert view(lobby, a)["you"]["found"] == "Karil"
    assert "5 brothers" in " ".join(line["text"] for line in a.inbox)
    for key in ("Ahrim", "Dharok", "Guthan", "Torag", "Verac"):
        do_crypt(lobby, a, key)
        assert view(lobby, a)["you"]["beaten"][-1] == key
    do_crypt(lobby, a, "Karil")
    assert runner.inside


def test_nobody_is_told_where_a_tunnel_is_or_which_doors_are_locked():
    lobby, (a, b) = racing(2)
    for p in (a, b):
        seen = view(lobby, p)
        assert seen["you"]["found"] is None and seen["you"]["doors"] == []
        assert "tunnel" not in json.dumps(seen).lower() and "locked" not in json.dumps(seen)
    into_tunnels(lobby, a)
    sight = lobby.sight(a)
    lobby.tick()
    known = {tuple(t) for t in view(lobby, a)["you"]["doors"]}
    assert known == lobby.race.locked & (sight | lobby.sight(a))
    assert view(lobby, b)["you"]["doors"] == [] and view(lobby, b)["you"]["found"] is None
    assert [s for s in view(lobby, b)["standings"] if s["id"] == a.id] == [{"id": a.id, "beaten": 5, "inside": True}]


def test_locked_doors_hold():
    lobby, (a,) = racing()
    into_tunnels(lobby, a)
    door = next(iter(lobby.race.locked))
    a.x, a.y = min(MAP.within_steps(door, 1), key=lambda t: t == door)
    a.path = deque([door])
    lobby.tick()
    assert a.tile != door


# ----- The fights -----


def woken(key, players=1):
    lobby, everyone = racing(players, "Karil" if key != "Karil" else "Ahrim")
    a = everyone[0]
    here = PLACE["brothers"][key]
    go(lobby, a, "dig", here["mound"])
    go(lobby, a, "search", here["coffin"][0])
    return lobby, everyone, lobby.race.runners[a.id]


@pytest.mark.parametrize("key", BROTHERS)
def test_the_right_prayer_keeps_you_alive_and_none_is_deadly(key):
    lobby, (a,), runner = woken(key)
    win_fight(lobby, a)
    assert runner.beaten == [key] and runner.deaths == 0
    assert runner.health == FULL or key == "Verac"
    assert a.prayer is None  # They have to pray again for the next one.


def test_each_brother_hurts_in_his_own_way(monkeypatch):
    monkeypatch.setattr(random, "randint", lambda low, high: high)
    monkeypatch.setattr(random, "random", lambda: 0.99)
    lobby, (a,), runner = woken("Ahrim")
    race = lobby.race

    def struck_by(key, health=HEALTH, prayer=None):
        runner.foe = barrows.Foe(key, a.tile, health)
        runner.health, runner.hardest, a.energy, a.prayer = FULL, barrows.HARDEST, 100, prayer
        race.strike(a, runner, BROTHERS[key])
        return FULL - runner.health

    assert struck_by("Dharok", 60) == 20 and struck_by("Dharok", 10) == 45
    assert struck_by("Guthan", 30) and runner.foe.health == 39
    assert struck_by("Torag") and a.energy == 80
    assert struck_by("Ahrim") and runner.hardest == 16
    assert struck_by("Karil") == 15
    for key, him in BROTHERS.items():
        assert struck_by(key, prayer=him["style"]) == 0
        assert struck_by(key, prayer=next(s for s in barrows.STYLES if s != him["style"])) > 0
    monkeypatch.setattr(random, "random", lambda: 0.1)
    assert struck_by("Verac", prayer="melee") > 0  # Straight through it
    assert struck_by("Torag", prayer="melee") == 0


def test_beating_a_brother_often_enough_earns_his_gear(monkeypatch):
    progress = server.progress
    gear = {"Ahrim": "ahrimstaff", "Dharok": "greataxe", "Guthan": "warspear", "Karil": "karilbow", "Torag": "hammers", "Verac": "flail"}
    assert set(gear) == set(BROTHERS)
    lobby, (a,) = racing()
    runner = lobby.race.runners[a.id]
    for key, weapon in gear.items():
        for n in range(1, 7):
            runner.foe, runner.beaten = barrows.Foe(key, a.tile), []
            a.inbox.clear()
            lobby.race.beat(a, runner)
            said = [line["text"] for line in a.inbox]
            assert f"Your {key} kill count is: {n}" in said
            assert progress.may_wield(a.skills, "hat", f"{key.lower()}helm")
            assert progress.may_wield(a.skills, "body", f"{key.lower()}body") == (n >= 3)
            assert progress.may_wield(a.skills, "weapon", weapon) == (n >= 5)
            assert sum("unlocked" in text for text in said) == (n in (1, 3, 5))
        others = [k for k in list(gear)[list(gear).index(key) + 1 :]]
        assert not any(progress.may_wield(a.skills, "hat", f"{k.lower()}helm") for k in others)


def test_the_greataxe_comes_either_way_but_only_once():
    progress = server.progress
    counts = progress.none()
    assert progress.achieve(counts, "barrows") == ["Dharok's greataxe"]
    assert [progress.achieve(counts, "dharokKills") for _ in range(5)] == [["Dharok's helm"], [], ["Dharok's armour"], [], []]
    counts = progress.none()
    won = [progress.achieve(counts, "dharokKills") for _ in range(5)]
    assert won[4] == ["Dharok's greataxe"] and progress.may_wield(counts, "weapon", "greataxe")
    assert progress.achieve(counts, "barrows") == []


def test_the_page_can_draw_every_brothers_gear():
    worn = (STATIC / "characters.js").read_text(encoding="utf-8")
    drawn = (STATIC / "gear.js").read_text(encoding="utf-8")
    for key in BROTHERS:
        assert re.search(rf"^  {key.lower()}\(\{{", worn, re.M)
        assert all(re.search(rf"^  {key.lower()}{part}: \{{", drawn, re.M) for part in ("helm", "body"))
    assert all(re.search(rf"^  {weapon}: \{{", drawn, re.M) for weapon in ("ahrimstaff", "warspear", "karilbow", "hammers", "flail"))


def test_dying_sends_you_back_out_but_keeps_what_you_have_done():
    lobby, (a,), runner = woken("Dharok")
    runner.beaten = ["Torag"]
    runner.health = 1
    a.prayer = "magic"
    for _ in range(40):
        lobby.tick()
        if runner.deaths:
            break
    assert runner.deaths == 1 and a.alive and runner.foe is None and runner.health == FULL
    assert lobby.race.mound(a.tile) == "Dharok" and runner.beaten == ["Torag"]
    assert "Melee" in a.inbox[-1]["text"]


def test_he_does_not_follow_you_out_and_is_well_again():
    lobby, (a,), runner = woken("Torag")
    runner.foe.health = 5
    go(lobby, a, "climb", PLACE["brothers"]["Torag"]["stairs"])
    assert runner.foe is None and runner.beaten == []
    go(lobby, a, "dig", a.tile)
    go(lobby, a, "search", PLACE["brothers"]["Torag"]["coffin"][1])
    assert runner.foe.health == HEALTH


def test_you_can_step_away_and_attack_again():
    lobby, (a,), runner = woken("Ahrim")
    lobby.pray(a, "magic")
    lobby.walk(a, a.x - 3, a.y)
    for _ in range(4):
        lobby.tick()
    a.fighting = False
    assert lobby.state_for(a)["you"]["canFight"]
    lobby.attack(a)
    win_fight(lobby, a, prays=False)
    assert runner.beaten == ["Ahrim"]


def test_everyone_fights_their_own():
    lobby, (a, b), runner = woken("Ahrim", 2)
    go(lobby, b, "dig", PLACE["brothers"]["Ahrim"]["mound"])
    assert view(lobby, b)["foes"][0]["id"] == a.id and not lobby.state_for(b)["you"]["canFight"]
    go(lobby, b, "search", PLACE["brothers"]["Ahrim"]["coffin"][0])
    assert {f["id"] for f in view(lobby, b)["foes"]} <= {a.id, b.id} and lobby.race.runners[b.id].foe is not runner.foe


def test_nonsense_and_far_off_requests_do_nothing():
    lobby, (a,) = racing()
    start = a.tile
    for action in ("search", "open", "climb", "dig"):
        lobby.race.do(a, action)
    lobby.pray(a, "melee")
    lobby.attack(a)
    assert a.tile == start and a.prayer is None and not a.fighting
    lobby.go_and_do(a, "open", *PLACE["chest"][0])  # From above ground there is no way to it.
    for _ in range(60):
        lobby.tick()
    assert lobby.phase == "play"


def test_leaving_coming_back_and_coming_late():
    lobby, (a, b, c) = racing(3)
    lobby.leave(b)
    assert not any("PKer" in line["text"] for line in a.inbox)
    late = lobby.join("Late")
    assert view(lobby, late)["you"] is None and not late.alive
    go(lobby, late, "dig", PLACE["brothers"]["Verac"]["mound"])  # Ghosts can come and watch.
    assert lobby.race.crypt(late) == "Verac" and [n["action"] for n in view(lobby, late)["near"]] in ([], ["climb"])
    lobby.leave(a)
    lobby.tick()
    assert lobby.phase == "play" and {s["id"] for s in view(lobby, c)["standings"]} >= {c.id}


@pytest.mark.parametrize("seed", range(3))
def test_random_clicking_never_breaks_a_race(seed):
    random.seed(seed)
    lobby, players = racing(5)
    lobby.leave = lambda p: None
    for turn in range(500):
        for p in players:
            roll = random.random()
            near = view(lobby, p)["near"]
            if near and roll < 0.4:
                pick = random.choice(near)
                lobby.go_and_do(p, pick["action"], pick["x"], pick["y"])
            elif roll < 0.5:
                lobby.walk(p, p.x + random.randint(-7, 7), p.y + random.randint(-7, 7))
            elif roll < 0.55:
                key = random.choice(list(BROTHERS))
                lobby.go_and_do(p, "dig", *PLACE["brothers"][key]["mound"])
            elif roll < 0.6:
                lobby.pray(p, random.choice(barrows.STYLES))
            elif roll < 0.62:
                lobby.follow(p, random.choice(players).id)
            elif roll < 0.63:
                lobby.do_emote(p, "dance")
        lobby.tick()
        for p in players:
            assert MAP.is_open(*p.tile) and p.tile not in lobby.race.locked
            assert 0 < lobby.race.runners[p.id].health <= FULL
        json.dumps(lobby.state_for(random.choice(players)))
        if lobby.phase == "over":
            break
    assert any(r.beaten or r.deaths for r in lobby.race.runners.values())


def test_the_page_gets_no_roofs():
    assert server.place(MAP)["buildings"] == [] and server.place(game.MAPS[0])["buildings"]
