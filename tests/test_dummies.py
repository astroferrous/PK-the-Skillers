"""The dummies by the bank, for trying weapons out on in the lobby."""

import random
import re
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import arena
import game
from game import MAPS, Lobby, apart


def at_dummy(n=0, weapon="whip", away=1):
    lobby = Lobby("TEST", MAPS[0])
    a, b = lobby.join("A"), lobby.join("B")
    lobby.change_setting(a, "map", n)
    dummy = lobby.map.dummies[0]
    a.gear = {**a.gear, "weapon": weapon}
    a.x, a.y = next(t for t in lobby.map.within_steps(lobby.map.spawns[0], 40) if apart(t, dummy) == away and lobby.map.clear_shot(t, dummy) and dummy in lobby.map.sight_from(*t, away))
    return lobby, a, b, dummy


def blows(lobby, ticks):
    seen = {}
    for _ in range(ticks):
        lobby.tick()
        seen |= {spec.id: spec for spec in lobby.specs}
    return list(seen.values())


@pytest.mark.parametrize("n", range(len(MAPS)))
def test_every_map_has_one_by_the_bank_that_is_in_nobodys_way(n):
    m = MAPS[n]
    assert m.dummies
    for dummy in m.dummies:
        assert min(apart(dummy, bank) for bank in m.banks) <= 6 and dummy not in m.spawns
        for start in m.spawns:
            assert apart(m.path_beside(start, dummy)[-1] if m.path_beside(start, dummy) else start, dummy) == 1
    lobby, a, b, dummy = at_dummy(n)
    a.x, a.y = lobby.map.spawns[0]
    lobby.go_and_do(a, "dummy", *dummy)
    assert blows(lobby, 25) and a.sparring == dummy and apart(a.tile, dummy) == 1


@pytest.mark.parametrize("weapon", game.MOST)
def test_a_special_attack_always_hits_as_hard_as_it_can(weapon):
    lobby, a, b, dummy = at_dummy(weapon=weapon)
    for seed in range(5):
        random.seed(seed)
        lobby.go_and_do(a, "dummySpec", *dummy)
        lobby.tick()
        first = blows(lobby, 9)[0]
        assert first.special and first.kind == weapon and first.hits == game.MOST[weapon] and first.spot == dummy
        sent = next(s for s in lobby.state_for(b)["specs"] if s["spot"]) if lobby.specs else None
        assert sent is None or sent["target"] is None
        if weapon != "staff":
            assert game.best_hits(weapon, first.hits) == first.best and all(first.best)
        lobby.walk(a, *a.tile)
    # No luck does better.
    if weapon in game.SPECS:
        assert max(sum(game.SPECS[weapon]()) for _ in range(5000)) <= sum(game.MOST[weapon])


@pytest.mark.parametrize("weapon", [None, *arena.WEAPONS])
def test_usual_attacks_go_on_at_the_speed_of_the_arena(weapon):
    random.seed(3)
    lobby, a, _, dummy = at_dummy(weapon=weapon)
    kind = arena.WEAPONS.get(weapon, arena.FISTS)
    lobby.go_and_do(a, "dummy", *dummy)
    hits = blows(lobby, 200)
    times = [spec.at for spec in hits]
    assert {b - a for a, b in zip(times, times[1:])} == {kind.speed}
    assert not any(spec.special or any(spec.best) for spec in hits)
    assert 0 < max(spec.hits[0] for spec in hits) <= kind.most
    lobby.walk(a, *lobby.map.spawns[3])
    assert a.sparring is None and not [s for s in blows(lobby, 20) if s.at > times[-1] + 1]


def test_staves_and_bows_stay_where_they_are():
    for weapon, away in (("twistedbow", 5), ("staff", 5)):
        lobby, a, _, dummy = at_dummy(weapon=weapon, away=away)
        spot = a.tile
        lobby.go_and_do(a, "dummy", *dummy)
        assert blows(lobby, 6) and a.tile == spot
    lobby, a, _, dummy = at_dummy(weapon="whip", away=5)
    lobby.go_and_do(a, "dummy", *dummy)
    assert blows(lobby, 9) and apart(a.tile, dummy) == 1


def test_a_special_fits_in_between_and_the_usual_attacks_go_on():
    lobby, a, _, dummy = at_dummy(weapon="godsword")
    lobby.go_and_do(a, "dummy", *dummy)
    blows(lobby, 8)
    lobby.go_and_do(a, "dummySpec", *dummy)
    assert [spec.special for spec in blows(lobby, 22) if spec.at > 8][:3] == [True, False, False]


@pytest.mark.parametrize("weapon", [None, "greataxe", "pickaxe"])
def test_what_has_no_special_attack_just_hits(weapon):
    lobby, a, _, dummy = at_dummy(weapon=weapon)
    lobby.go_and_do(a, "dummySpec", *dummy)
    assert not any(spec.special for spec in blows(lobby, 20))


def test_it_is_only_for_the_lobby_and_earns_nothing():
    lobby, a, _, dummy = at_dummy()
    before = list(a.skills)
    lobby.go_and_do(a, "dummy", 0, 0)
    assert not blows(lobby, 3)
    lobby.go_and_do(a, "dummy", *dummy)
    assert blows(lobby, 9) and a.skills == before
    for n in "CD":
        lobby.join(n)
    lobby.start(a)
    assert a.sparring is None
    lobby.go_and_do(a, "dummy", *dummy)
    lobby.specs = []
    assert not blows(lobby, 25)


def test_the_page_knows_what_a_dummy_is():
    page = (Path(__file__).parents[1] / "static" / "client.js").read_text(encoding="utf-8")
    assert all(m.objects[y][x] == re.search(r'DUMMY_LETTER = "(.)"', page)[1] for m in MAPS for x, y in m.dummies)


def test_the_maul_needs_no_time_and_can_hit_twice_at_once():
    lobby, a, b, dummy = at_dummy(weapon="maul")
    lobby.go_and_do(a, "dummy", *dummy)
    for _ in range(3):
        lobby.tick()
    for asked in (1, 2, 5, 1):
        for _ in range(asked):
            lobby.go_and_do(a, "dummySpec", *dummy)
        lobby.tick()
        last, count = lobby.specs[-1], min(asked, 2)
        assert last.special and last.at == lobby.tick_count and last.hits == [55] * count and last.best == [True] * count
    # On someone else in the lobby too
    b.x, b.y = a.x, a.y
    for asked in (1, 2, 1):
        for _ in range(asked):
            lobby.spec(a, b.id)
        lobby.tick()
        assert lobby.specs[-1].target == b.id and lobby.specs[-1].at == lobby.tick_count and len(lobby.specs[-1].hits) == asked
        assert len(lobby.state_for(b)["specs"][-1]["best"]) == asked


def test_nothing_else_skips_the_wait():
    lobby, a, _, dummy = at_dummy(weapon="godsword")
    seen = {}
    for _ in range(4):
        for _ in range(3):
            lobby.go_and_do(a, "dummySpec", *dummy)
        lobby.tick()
        seen |= {s.id: s for s in lobby.specs}
    assert [s.hits for s in seen.values()] == [game.MOST["godsword"]]
