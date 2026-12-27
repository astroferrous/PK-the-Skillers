"""The Hunllef: its two styles, its crystals, its tornadoes and what it drops."""

import random

import pytest
from test_rules import put, with_dragon

import boss
import game
import progress


def with_hunllef(*fighters, form="magic", count=6):
    lobby, players = with_dragon(count, kind="hunllef")
    it = lobby.boss
    it.form, it.left, it.storm_in, it.rest = form, 999, 9999, 9999
    it.health = it.full = 99999
    for i, n in enumerate(fighters):
        put(players[n], 38 + i, 39)
        lobby.attack(players[n])
        assert players[n].fighting
    return lobby, players, it


def strike(lobby):
    """One attack, from starting to landing and being over"""
    lobby.boss.rest = 1
    lobby.tick()
    for _ in range(boss.CLAW_WIND + boss.SHOWN):
        lobby.tick()
        if lobby.phase != "play":
            return


@pytest.fixture(autouse=True)
def calm(monkeypatch):
    monkeypatch.setattr(boss, "SPIKES", 0)


@pytest.mark.parametrize("form, wrong", [("magic", "ranged"), ("ranged", "magic")])
def test_its_glow_says_what_to_pray_and_three_hits_kill(form, wrong):
    lobby, (_, a, b, c, *_), it = with_hunllef(1, 2, form=form)
    assert lobby.state_for(a)["boss"]["form"] == form
    lobby.pray(a, form)
    lobby.pray(b, wrong)
    for n in range(1, 4):
        assert b.alive
        strike(lobby)
        assert (a.jad_hits, b.jad_hits) == (0, n)
    assert a.alive and not b.alive and b.known_dead
    assert any(line["text"] == f"{b.name} was killed by The Crystalline Hunllef!" for line in c.inbox)
    assert lobby.body_in_reach(a) is None  # Nothing to report


def test_it_changes_style_every_few_attacks():
    lobby, (_, a, *_), it = with_hunllef(1)
    seen = []
    for _ in range(3 * boss.SWAPS):
        a.jad_hits = 0
        seen.append(it.form)
        strike(lobby)
    assert seen == ["magic"] * boss.SWAPS + ["ranged"] * boss.SWAPS + ["magic"] * boss.SWAPS


@pytest.mark.parametrize("dodges", [True, False])
def test_the_crystals_have_to_be_dodged(dodges, monkeypatch):
    monkeypatch.setattr(boss, "SPIKES", 1)
    lobby, (_, a, *_), it = with_hunllef(1)
    lobby.pray(a, "magic")
    it.rest = 1
    lobby.tick()
    assert it.breath == {"kind": "crystal", "x": a.x, "y": a.y, "ticks": boss.WARNING}
    if dodges:
        put(a, a.x + 2, a.y)
    for _ in range(boss.WARNING):
        lobby.tick()
    assert a.jad_hits == (0 if dodges else 1)


def test_a_tornado_catches_those_who_stand_still_but_not_those_who_walk():
    for walks in (False, True):
        lobby, (_, a, b, *_), it = with_hunllef(1)
        put(b, 38, 40)
        lobby.set_running(a, False)
        it.storm_in = 1
        lobby.tick()
        (storm,) = it.storms
        assert storm["on"] == a.id
        assert lobby.state_for(a)["boss"]["storms"][0]["yours"] and not any(s["yours"] for s in lobby.state_for(b)["boss"]["storms"])
        if walks:
            lobby.walk(a, 24, 39)
        for _ in range(boss.STORM_LASTS + 1):
            lobby.tick()
        assert not it.storms
        assert a.jad_hits == (0 if walks else 1) and b.jad_hits == 0


def test_a_meeting_ends_whatever_it_was_doing():
    lobby, (_, a, *_), it = with_hunllef(1)
    it.storm_in = it.rest = 1
    lobby.tick()
    assert it.storms and it.attack
    lobby.boss.wait()
    assert not it.storms and not it.attack


@pytest.mark.parametrize("lucky", [True, False])
def test_its_bow_is_only_for_those_who_fought_and_lived(lucky, monkeypatch):
    monkeypatch.setattr(boss, "DROP_CHANCE", 1 if lucky else 0)
    lobby, (_, a, b, c, *_), it = with_hunllef(2)
    a.stats["boss"], a.alive = 5, False
    it.health = 1
    for _ in range(60):
        lobby.tick()
        if lobby.boss_slain:
            break
    assert lobby.boss_slain
    for p, has in ((a, False), (b, lucky), (c, False)):
        assert progress.may_wield(p.skills, "weapon", "bowfa") == has
    assert not progress.may_wield(b.skills, "weapon", "blowpipe")


def test_it_can_be_practised_and_comes_first_if_chosen():
    random.seed(4)
    lobby = game.Lobby("TEST", game.MAPS[3])
    host = lobby.join("Host")
    lobby.practise(host, "hunllef")
    assert lobby.boss.kind == "hunllef" and lobby.boss.deadly == 3
    lobby.practise(host, None)
    lobby.change_setting(host, "firstBoss", 3)
    assert lobby.next_boss() == "hunllef"
    lobby.boss_games = 1
    assert lobby.next_boss() == "kbd"
