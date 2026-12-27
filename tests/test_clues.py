"""Clue scrolls, from finding one to what is in the casket."""

import json
import random

import pytest
from test_rules import put, started

import clues
import game
import progress

MAPS = [m for m in game.MAPS if not (m.barrows or m.arena)]


def solve(lobby, p):
    """Do the step they are on, through the same messages as a person."""
    step = p.clue.step
    spot = step["spot"]
    if step["room"]:
        spot = next(t for t in lobby.map._anywhere() if lobby.map.room_at(*t) == step["room"])
    put(p, *spot)
    if step["kind"] == "emote":
        lobby.do_emote(p, step["act"])
        return
    lobby.dig(p)
    assert p.emote == "dig"
    for _ in range(clues.DIG_LENGTH):
        lobby.tick()


@pytest.mark.parametrize("game_map", MAPS)
def test_every_clue_can_be_done(game_map):
    random.seed(3)
    walkable = set(game_map._anywhere())
    kinds = set()
    for _ in range(150):
        clue = clues.Clue(game_map)
        for step in clue.steps:
            kinds.add(step["kind"])
            assert step["spot"] in walkable
            if step["room"]:
                assert any(game_map.room_at(*t) == step["room"] for t in walkable)
            if step["kind"] == "map":
                assert step["left"] <= step["spot"][0] < step["left"] + clues.WIDE
                assert step["top"] <= step["spot"][1] < step["top"] + clues.TALL
                assert 0 <= step["left"] <= game_map.width - clues.WIDE and 0 <= step["top"] <= game_map.height - clues.TALL
            if step["kind"] == "bearings":
                x, y = game_map.bell
                for part in step["text"].split(". Dig ")[1].rstrip(".").split(" and "):
                    n, _, way = part.split()
                    x += int(n) * {"west": -1, "east": 1}.get(way, 0)
                    y += int(n) * {"north": -1, "south": 1}.get(way, 0)
                assert (x, y) == step["spot"]
            if step["kind"] == "anagram":
                said = step["text"].split(": ")[1]
                assert sorted(said) == sorted(step["room"].upper().replace("'", "")) and said != step["room"].upper()
    assert kinds == {"emote", "anagram", "map", "bearings"}


def test_a_whole_clue(monkeypatch):
    random.seed(1)
    lobby, (pker, a, *rest) = started()
    monkeypatch.setattr(clues, "FOUND", 1)
    lobby._find_clue(a, "here")
    a.energy = 3
    first = a.clue
    lobby._find_clue(a, "here")
    assert a.clue is first  # One at a time
    for n in range(clues.STEPS):
        assert lobby.state_for(a)["you"]["clue"]["step"] == n + 1
        solve(lobby, a)
    assert a.clue is None and a.stats["clues"] == 1 and a.energy == game.MAX_ENERGY
    assert a.skills[progress.WINS + progress.STATS.index("clues")] == 1
    assert any("casket" in line["text"] for line in a.inbox)
    assert not any("clue" in line["text"] or "casket" in line["text"] for p in (pker, *rest) for line in p.inbox)


def test_the_wrong_place_does_nothing_and_walking_off_stops_the_digging():
    random.seed(1)
    lobby, (_, a, *_) = started()
    while not a.clue or not any(step["kind"] == "bearings" for step in a.clue.steps):
        a.clue = clues.Clue(lobby.map)
    a.clue.at = next(i for i, step in enumerate(a.clue.steps) if step["kind"] == "bearings")
    at = a.clue.at
    x, y = a.clue.step["spot"]
    put(a, *next(t for t in lobby.map._anywhere() if game.apart(t, (x, y)) > 5))
    lobby.dig(a)
    for _ in range(4):
        lobby.tick()
    assert a.clue.at == at and a.inbox[-1]["text"] == "Nothing interesting happens."
    a.inbox.clear()
    lobby.dig(a)
    there = next(iter(lobby.map.within_steps(a.tile, 1).keys() - {a.tile}))
    lobby.walk(a, *there)
    for _ in range(5):
        lobby.tick()
    assert not a.inbox and a.emote is None


def test_only_its_owner_knows_about_a_clue_and_answers_are_never_sent():
    random.seed(2)
    lobby, (pker, a, b, *_) = started()
    a.clue = clues.Clue(lobby.map)
    assert lobby.state_for(b)["you"]["clue"] is None and not lobby.state_for(b)["you"]["canDig"]
    for i, step in enumerate(a.clue.steps):
        a.clue.at = i
        view = lobby.state_for(a)["you"]["clue"]
        assert not {"spot", "room", "act"} & set(view)
        if step["kind"] == "anagram":
            assert step["room"] not in json.dumps(view)
    lobby.dig(b)
    assert b.emote is None  # Nothing to dig for


def test_kills_drop_them_too_and_they_end_with_the_game(monkeypatch):
    monkeypatch.setattr(clues, "FOUND", 1)
    lobby, (pker, a, b, *_) = started()
    put(pker, 25, 18)
    put(a, 25, 18)
    pker.kill_wait = 0
    lobby.kill(pker)
    assert pker.clue
    lobby._call_meeting("x")
    assert pker.clue  # Kept through a meeting
    lobby._finish("adventurers", "x")
    assert not any(p.clue for p in lobby.players.values())


def test_the_rare_drops_are_1_in_50_each():
    random.seed(5)
    found = [clues.open_casket()[0] for _ in range(100000)]
    for key in ("rangerhat", "pickaxe", "rangerboots", "wizardboots"):
        assert abs(found.count(key) / len(found) - 1 / 50) < 0.002
        assert progress.ITEMS[key]["stat"] == key


@pytest.mark.parametrize("key, slot", [("rangerhat", "hat"), ("pickaxe", "weapon"), ("rangerboots", "boots"), ("wizardboots", "boots")])
def test_a_rare_is_unlocked_and_told_to_all_only_at_the_end(monkeypatch, key, slot):
    random.seed(1)
    lobby, (_, a, b, *_) = started()
    monkeypatch.setattr(clues, "open_casket", lambda: (key, "x"))
    assert not progress.may_wield(a.skills, slot, key)
    a.clue = clues.Clue(lobby.map)
    for _ in range(clues.STEPS):
        solve(lobby, a)
    assert progress.may_wield(a.skills, slot, key)
    told = lambda p: any(progress.ITEMS[key]["name"] in line["text"] for line in p.inbox)
    assert told(a) and not told(b)
    lobby._finish("adventurers", "x")
    assert told(b)
    gear = progress.wield(progress.bare(), slot, key)
    assert progress.allowed_gear(a.skills, gear) == gear


@pytest.mark.parametrize("count", range(1, clues.MOST_STEPS + 1))
def test_the_host_chooses_how_many_steps(monkeypatch, count):
    random.seed(count)
    for m in MAPS:
        steps = clues.Clue(m, count).steps
        assert len(steps) == count and all(a["kind"] != b["kind"] for a, b in zip(steps, steps[1:]))
    lobby = game.Lobby("TEST", MAPS[0])
    host, *_ = [lobby.join(f"P{i}") for i in range(4)]
    lobby.change_setting(host, "clueSteps", count)
    lobby.settings.update(boss=0, weather=0)
    lobby.start(host)
    monkeypatch.setattr(clues, "FOUND", 1)
    lobby._find_clue(host, "here")
    assert lobby.state_for(host)["you"]["clue"]["of"] == count
    for n in range(count):
        assert host.clue.at == n
        solve(lobby, host)
    assert host.clue is None and host.stats["clues"] == 1


def test_the_dead_cannot_dig_or_do_clues(monkeypatch):
    random.seed(2)
    monkeypatch.setattr(clues, "FOUND", 1)
    lobby, (pker, a, *_) = started()
    while not a.clue or a.clue.step["kind"] == "emote":
        a.clue = clues.Clue(lobby.map)
    put(a, *(a.clue.step["spot"] if not a.clue.step["room"] else next(t for t in lobby.map._anywhere() if lobby.map.room_at(*t) == a.clue.step["room"])))
    lobby.dig(a)
    assert a.emote == "dig"
    a.alive = False  # Halfway through
    for _ in range(clues.DIG_LENGTH + 1):
        lobby.tick()
    assert a.clue.at == 0
    you = lobby.state_for(a)["you"]
    assert you["clue"] is None and not you["canDig"]
    lobby.dig(a)
    assert a.emote is None
    a.clue = None
    lobby._find_clue(a, "here")
    assert a.clue is None
