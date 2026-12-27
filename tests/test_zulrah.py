"""Zulrah: its three forms, its venom, and going under in between."""

import random

import pytest
from test_rules import put, with_dragon

import boss
import game
import progress


def with_zulrah(*fighters, form="green", count=6):
    lobby, players = with_dragon(count, kind="zulrah")
    it = lobby.boss
    it.form, it.since, it.left = form, 999, 999
    for i, n in enumerate(fighters):
        put(players[n], 38 + i, 39)
        lobby.attack(players[n])
        assert players[n].fighting
    it.rest = 9999
    return lobby, players, it


def strike(lobby):
    """One attack, from starting to landing"""
    it = lobby.boss
    it.health = it.full
    it.attack = it.breath = None
    it.clouds.clear()
    it.rest = 1
    lobby.tick()
    for _ in range(4):
        lobby.tick()
        if it.ending or lobby.phase != "play":
            return


@pytest.mark.parametrize("form, right, wrong", [("green", "ranged", "magic"), ("blue", "magic", "ranged")])
def test_the_colour_says_what_to_pray(form, right, wrong, monkeypatch):
    monkeypatch.setattr(boss, "VENOM", 0)
    lobby, (_, a, b, c, *_), it = with_zulrah(1, 2, form=form)
    lobby.pray(a, right)
    lobby.pray(b, wrong)
    for n in range(1, it.deadly + 1):
        assert b.alive
        strike(lobby)
        assert a.jad_hits == 0 and b.jad_hits == n
    assert a.alive and not b.alive and b.known_dead
    assert any(line["text"] == f"{b.name} was killed by Zulrah!" for line in c.inbox)
    assert lobby.body_in_reach(a) is None  # Nothing to report


@pytest.mark.parametrize("dodges", [True, False])
def test_the_tail_has_to_be_dodged(dodges):
    lobby, (_, a, *_), it = with_zulrah(1, form="red")
    it.rest = 1
    lobby.tick()
    assert it.breath["kind"] == "tail" and it.attack is None and it.breath["ticks"] == boss.WARNING
    if dodges:
        lobby.walk(a, 35, 39)
    for _ in range(boss.WARNING):
        lobby.tick()
    assert a.jad_hits == (0 if dodges else 1)
    assert [h["kind"] for h in lobby.state_for(a)["boss"]["hurts"]] == ([] if dodges else ["tail"])


def test_venom_stays_and_hurts_once(monkeypatch):
    monkeypatch.setattr(boss, "VENOM", 1)
    lobby, (_, a, b, *_), it = with_zulrah(1)
    a.prayer = "ranged"
    strike(lobby)
    assert len(it.clouds) == 1 and a.jad_hits == 1
    it.rest = 9999
    cloud = it.clouds[0]
    lobby.tick()
    assert a.jad_hits == 1  # Not every tick
    put(b, cloud["x"], cloud["y"])
    lobby.tick()
    assert b.jad_hits == 1  # Walking into it counts
    assert lobby.state_for(a)["boss"]["clouds"]
    for _ in range(boss.CLOUD_LASTS):
        lobby.tick()
    assert not it.clouds


def test_it_dives_and_comes_up_as_something_else_nearby():
    random.seed(4)
    lobby, (_, a, *_), it = with_zulrah(1)
    home, forms = it.tile, set()
    everywhere = set(lobby.map._anywhere())
    moved = 0
    for _ in range(12):
        was, tile = it.form, it.tile
        it.left, it.since, it.rest = 999, 1, 9999
        a.fighting = True
        lobby.tick()
        assert it.under and not a.fighting and not lobby.boss_in_reach(a)
        health = it.health
        for _ in range(boss.DIVES):
            assert it.under and lobby.state_for(a)["boss"]["under"]
            lobby.tick()
        assert not it.under and it.form != was and it.health == health
        forms.add(it.form)
        moved += it.tile != tile
        assert game.apart(it.tile, home) <= boss.ROAMS and it.tiles <= everywhere
        assert not any(p.tile in it.tiles for p in lobby.players.values())
        assert len(lobby.map.within_steps(lobby.map.spawns[0], 9999, it.tiles)) == len(everywhere) - 9
    assert forms == set(boss.FORMS) and moved > 5


def test_a_meeting_clears_the_venom_and_only_those_near_see_it():
    lobby, (_, a, far, *_), it = with_zulrah(1)
    it.clouds.append({"x": 38, "y": 39, "left": 5, "hurt": {a.id}})
    assert lobby.state_for(a)["boss"]["clouds"] and not lobby.state_for(far)["boss"]["clouds"]
    lobby._call_meeting("x")
    lobby._resume()
    assert it.clouds == [] and it.attack is None


def test_it_leaves_in_the_end():
    lobby, (_, a, *_), it = with_zulrah()
    it.left = 3
    for _ in range(12):
        lobby.tick()
    assert lobby.boss is None and not lobby.boss_slain
    assert any("got bored" in line["text"] for line in a.inbox)


def slay(kind, lucky, monkeypatch):
    lobby, players = with_dragon(6, kind=kind)
    monkeypatch.setattr(boss, "DROP_CHANCE", 1 if lucky else 0)
    _, a, b, *_ = players
    a.stats["boss"], a.alive = 5, False  # The dead who helped get their chance as well.
    put(b, 38, 39)
    lobby.attack(b)
    lobby.boss.health = 1
    for _ in range(60):
        lobby.tick()
        if lobby.boss_slain:
            break
    assert lobby.boss_slain
    return players


@pytest.mark.parametrize("kind, lucky", [("zulrah", True), ("zulrah", False), ("kbd", True), ("jad", True)])
def test_its_drops_are_for_everyone_who_hit_it(kind, lucky, monkeypatch):
    _, a, b, c, *_ = slay(kind, lucky, monkeypatch)
    for p, slots in ((a, True), (b, True), (c, False)):
        for item, slot in (("blowpipe", "weapon"), ("trident", "weapon")):
            assert progress.may_wield(p.skills, slot, item) == (slots and lucky and kind == "zulrah")
    assert any("Valuable drop: Toxic blowpipe!" == line["text"] for line in b.inbox) == (lucky and kind == "zulrah")


def test_each_drop_is_1_in_10():
    random.seed(6)
    lobby, (_, a, *_), it = with_zulrah()
    a.stats["boss"] = 1
    for _ in range(20000):
        a.inbox.clear()
        lobby._drop_loot()
    for item in boss.DROPS["zulrah"]:
        assert abs(a.skills[progress.WINS + progress.STATS.index(item)] / 20000 - 0.1) < 0.01


@pytest.mark.parametrize("kind", boss.NAMES)
def test_ten_kills_of_a_boss_earn_its_helmet(kind, monkeypatch):
    mine, others = "slayer" + kind, [item for item in progress.ITEMS if item.startswith("slayer") and item != "slayer" + kind]
    _, a, b, c, *_ = slay(kind, False, monkeypatch)
    at = progress.WINS + progress.STATS.index(kind + "Slain")
    assert [p.skills[at] for p in (a, b, c)] == [1, 1, 0]  # Dead or alive, but only those who hit it
    assert not progress.may_wield(b.skills, "hat", mine)
    for n in range(2, 11):
        assert (progress.ITEMS[mine]["name"] in progress.achieve(b.skills, kind + "Slain")) == (n == 10)
    assert progress.may_wield(b.skills, "hat", mine) and not any(progress.may_wield(b.skills, "hat", item) for item in others)


def test_beating_every_boss_once_earns_the_slayer_helmet(monkeypatch):
    skills = progress.none()
    for n, kind in enumerate([*boss.NAMES, *boss.NAMES], 1):
        lobby, (_, a, *_) = with_dragon(6, kind=kind)
        monkeypatch.setattr(boss, "DROP_CHANCE", 0)
        a.skills, a.stats["boss"] = skills, 5
        while not lobby.boss:
            lobby.tick()
        lobby._drop_loot()
        assert progress.may_wield(skills, "hat", "slayer") == (n >= 4)
    assert skills[progress.WINS + progress.STATS.index("bosses")] == len(boss.NAMES) == progress.ITEMS["slayer"]["needed"]


def test_beating_every_boss_five_times_earns_the_bandos_armour():
    skills = progress.none()
    assert len(progress.SLAIN) == len(boss.NAMES)
    # More of some don't make up for the others.
    slain = [f"{kind}Slain" for kind in ["kbd"] * 9 + ["jad"] * 5 + ["zulrah"] * 6 + ["hunllef"] * 7]
    for n, stat in enumerate(slain, 1):
        assert ("Bandos armour" in progress.achieve(skills, stat)) == (n == 25)
        assert progress.may_wield(skills, "body", "bandos") == (n >= 25)
    # Nor is it unlocked again by one that was already past it.
    assert not any("Bandos armour" in progress.achieve(skills, stat) for stat in progress.SLAIN)


def test_practice_does_not_count():
    lobby = game.Lobby("TEST", game.MAPS[0])
    host = lobby.join("A")
    lobby.practise(host, "kbd")
    while not lobby.boss:
        lobby.tick()
    host.stats["boss"], lobby.boss.health = 5, 0
    for _ in range(5):
        lobby.tick()
    assert host.skills == progress.none()


def test_the_collection_log_names_the_right_boss():
    short = {"kbd": "KBD", "jad": "Jad", "zulrah": "Zulrah", "hunllef": "Hunllef"}
    for kind, name in short.items():
        for item in (*boss.DROPS[kind], "slayer" + kind):
            assert [n for n in short.values() if n in progress.ITEMS[item]["how"]] == [name]
        assert name in progress.ITEMS["slayer"]["how"]
