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


@pytest.mark.parametrize("weapon", [None, "greataxe", *game.SPECS])
def test_a_special_weapon_hits_no_harder_in_a_real_fight(weapon):
    random.seed(2)
    lobby, (a,) = racing()
    a.gear = {"weapon": weapon, "shield": None, "cape": 0}
    here = lobby.map.barrows["brothers"]["Torag"]
    blows, gaps, last = [], set(), None
    for _ in range(40):  # Enough to see the hardest blow there is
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


def practising(kind, count=3):
    lobby = game.Lobby("TEST", game.MAPS[0])
    players = [lobby.join(f"P{i}") for i in range(count)]
    lobby.practise(players[0], kind)
    assert lobby.boss.kind == kind
    lobby.boss.rest = 9999
    return lobby, players


def beside(lobby, player):
    x, y = lobby.boss.tile
    player.x, player.y = next((x + dx, y + dy) for dx, dy in ((2, 0), (-2, 0), (0, 2), (0, -2)) if lobby.map.is_open(x + dx, y + dy))


@pytest.mark.parametrize("kind", boss.NAMES)
def test_the_host_can_practise_any_group_event_in_the_lobby(kind):
    lobby, (host, a, _) = practising(kind)
    was = lobby.boss_kind
    beside(lobby, host)
    skills = list(host.skills)
    lobby.attack(host)
    assert host.fighting and lobby.state_for(a)["boss"]["kind"] == kind
    health = lobby.boss.health
    for _ in range(12):
        lobby.tick()
    assert lobby.boss.health < health
    lobby.boss.health, host.swing_wait, host.fighting, lobby.boss.under = 1, 0, True, 0
    for _ in range(40):
        lobby.tick()
        host.fighting = True
        if lobby.boss.ending:
            break
    assert lobby.boss.ending == "slain" and lobby.phase == "lobby"
    for _ in range(12):
        lobby.tick()
    # Nothing comes of it, and it is nobody's turn any sooner.
    assert lobby.boss is None and not lobby.boss_slain and list(host.skills) == skills and lobby.boss_kind == was
    assert not any("drop" in line["text"] for line in host.inbox)


def test_only_the_host_can_and_only_in_the_lobby():
    lobby, (host, a, b) = practising("jad")
    with pytest.raises(game.GameError):
        lobby.practise(a, "kbd")
    for bad in ("x", 5, [], {}, True):
        lobby.practise(host, bad)
        assert lobby.boss.kind == "jad"
    lobby.practise(host, "kbd")  # Instead of the other
    assert lobby.boss.kind == "kbd"
    a.prayer = "magic"
    lobby.practise(host, None)
    assert lobby.boss is None and a.prayer is None
    lobby.join("D")
    lobby.practise(host, "zulrah")
    lobby.start(host)
    assert lobby.boss is None and not lobby.boss_came
    lobby.practise(host, "jad")
    assert lobby.boss is None


def test_nobody_dies_in_practice():
    lobby, (host, a, _) = practising("jad")
    beside(lobby, a)
    lobby.attack(a)
    for n in (1, 2):
        lobby.boss.attack = {"id": n, "kind": "magic", "ticks": 0, "on": {a.id: None}}
        lobby._land_attack()
        assert a.jad_hits == n % 2
    assert a.alive and not lobby.bodies and a.tile == lobby.map.spawns[a.seat] and not a.fighting


def test_changing_the_map_sends_it_away_and_the_barrows_has_none():
    lobby, (host, *_) = practising("kbd")
    lobby.change_setting(host, "map", 1)
    assert lobby.boss is None
    lobby.practise(host, "kbd")
    assert lobby.boss
    lobby.change_setting(host, "map", 2)
    lobby.practise(host, "kbd")
    assert lobby.boss is None


def test_bots_join_in_with_practice():
    lobby = game.Lobby("TEST", game.MAPS[0])
    host = lobby.join("A")
    for _ in range(4):
        lobby.add_bot(host)
    lobby.practise(host, "kbd")
    for _ in range(100):
        lobby.tick()
        if not lobby.boss or lobby.boss.ending:
            break
    assert lobby.boss and lobby.boss.ending == "slain"
