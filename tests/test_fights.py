"""What can be seen in a meeting, and fights with a special weapon in hand."""

import random

import pytest
from test_barrows import racing
from test_rules import put, started

import barrows
import boss
import game


@pytest.mark.parametrize("phase", ["meeting", "result"])
@pytest.mark.parametrize("alive", [True, False])
def test_a_meeting_shows_nothing_of_where_the_others_are(phase, alive):
    lobby, (pker, a, b, *rest) = started()
    for p in (pker, a, b):
        put(p, 25, 18)
    lobby.kill(pker)
    b.alive = alive
    before = lobby.state_for(b)
    assert len(before["players"]) > 1 and before["bodies"]
    lobby.phase = phase
    after = lobby.state_for(b)
    assert [p["id"] for p in after["players"]] == [b.id]
    assert (after["players"][0]["x"], after["players"][0]["y"]) == b.tile  # For your own map
    assert after["bodies"] == after["casts"] == after["visitors"] == []
    assert len(after["roster"]) == len(lobby.players)
    lobby.phase = "play"
    assert lobby.state_for(b)["players"] == before["players"]


@pytest.mark.parametrize("weapon", [None, "whip", "greataxe", *game.SPECS])
def test_a_special_weapon_hits_no_harder_in_a_real_fight(weapon):
    random.seed(2)
    lobby, (a,) = racing()
    a.gear = {"weapon": weapon, "shield": None, "cape": 0}
    here = lobby.map.barrows["brothers"]["Torag"]
    blows, gaps, last = [], set(), None
    for _ in range(12):
        a.x, a.y = here["land"]
        lobby.race.wake(a, "Torag", (a.x + 1, a.y))
        runner = lobby.race.runners[a.id]
        last = None
        while runner.foe:
            runner.health = barrows.FULL
            was = runner.foe.health
            lobby.tick()
            if a.swung == lobby.tick_count:
                blows.append(was - (runner.foe.health if runner.foe else 0))
                gaps.add(a.swung - last if last else barrows.SWING)
                last = a.swung
        runner.beaten.clear()
    assert max(blows) == barrows.HARDEST and gaps == {barrows.SWING}
    assert not lobby.state_for(a)["specs"] and a.emote is None


def test_you_are_told_whose_blow_on_a_boss_it_is_only_if_you_can_see_them():
    lobby, (pker, a, b, *rest) = started()
    lobby._land_boss()
    it = lobby.boss
    for p in (a, b):
        put(p, it.tile[0] - 2, it.tile[1])
    put(rest[0], *max(lobby.map.spawns, key=lambda t: it.apart(t)))
    it.hits = [{"id": 1, "amount": 5, "at": lobby.tick_count, "by": a.id}, {"id": 2, "amount": 7, "at": lobby.tick_count, "by": rest[0].id}]
    told = [hit["by"] for hit in lobby.state_for(b)["boss"]["hits"]]
    assert told[0] == a.id and (told[1] is None) == (not lobby.can_see(b, rest[0]))


@pytest.mark.parametrize("barrows_game", [True, False])
def test_prayers_go_out_when_the_game_ends(barrows_game):
    lobby, players = racing(2) if barrows_game else started()
    a = players[-1]
    for p in players:
        p.prayer = "melee"
    lobby._finish(a.id if barrows_game else "adventurers", "x")
    assert lobby.phase == "over"
    assert all(p["prayer"] is None for p in lobby.state_for(a)["players"])
