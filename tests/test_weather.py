import random
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import weather
from game import MAPS, Lobby
from test_rules import started
from weather import KINDS, NEAREST, Weather


def in_weather(kind, **settings):
    lobby, players = started()
    lobby.settings.update(settings)
    lobby.weather.begin(kind)
    lobby.weather.depth = KINDS[kind]
    return lobby, players


@pytest.mark.parametrize("kind", KINDS)
def test_everyone_sees_less_whatever_their_role(kind):
    lobby, (pker, skiller, *_) = in_weather(kind, vision=9, imposterVision=11)
    assert (lobby.vision(skiller), lobby.vision(pker)) == (9 - KINDS[kind], 11 - KINDS[kind])
    # The server leaves out whoever that hides.
    skiller.x, skiller.y = 32, 24
    assert lobby.sight(skiller) <= lobby.map.sight_from(32, 24, 9, True)
    assert lobby.state_for(skiller)["weather"]["kind"] == kind


def test_it_never_leaves_anyone_blind_or_makes_them_see_farther():
    sky = Weather()
    sky.begin("fog")
    sky.depth = KINDS["fog"]
    for reach in range(3, 12):
        assert NEAREST <= sky.dims(reach) <= reach


def test_the_building_you_are_in_stays_in_view_and_lights_out_still_wins():
    lobby, (_, skiller, *_) = in_weather("fog")
    inside = lobby.map.inside[skiller.tile]
    assert inside <= lobby.sight(skiller)
    lobby.sabotage = "lights"
    assert lobby.vision(skiller) == 2


def test_it_comes_and_goes_a_tile_at_a_time():
    random.seed(4)
    sky, seen, depths, news = Weather(), [], [0], []
    for _ in range(3000):
        said = sky.tick()
        if said:
            news.append(said)
        if sky.kind and (not seen or said):
            seen.append(sky.kind)
        depths.append(sky.depth)
    assert set(seen) == set(KINDS)
    assert all(a != b for a, b in zip(seen, seen[1:]))
    assert all(abs(a - b) <= 1 for a, b in zip(depths, depths[1:]))
    assert max(depths) == max(KINDS.values())
    assert news[0] in weather.COMING.values() and news[1] in weather.GOING.values()


def test_a_meeting_clears_it():
    lobby, (_, skiller, *_) = in_weather("night")
    lobby._call_meeting("Someone rang the bell!")
    assert lobby.weather.kind is None and lobby.state_for(skiller)["weather"] is None
    assert lobby.vision(skiller) == lobby.settings["vision"]


@pytest.mark.parametrize("on", [0, 1])
def test_the_host_can_turn_it_off(on):
    lobby, players = started()
    lobby.settings.update(weather=on, boss=0)
    lobby.weather.wait = 2
    for _ in range(3):
        lobby.tick()
    assert bool(lobby.weather.kind) == bool(on)
    said = [line["text"] for line in players[1].inbox]
    assert any(text in said for text in weather.COMING.values()) == bool(on)


@pytest.mark.parametrize("settings", [{"map": 4}, {"map": 2, "barrows": 0}])
def test_none_in_the_arena_or_the_race(settings):
    lobby = Lobby("TEST", MAPS[0])
    host, _ = lobby.join("A"), lobby.join("B")
    for name, value in settings.items():
        lobby.change_setting(host, name, value)
    if lobby.arena:
        lobby.pick_team(host, host.id, 1)
        lobby.pick_team(host, 2, 2)
    lobby.start(host)
    lobby.weather.wait = 1
    for _ in range(5):
        lobby.tick()
    assert lobby.weather.kind is None


def test_none_underground():
    lobby = Lobby("TEST", MAPS[0])
    host, *_ = [lobby.join(n) for n in "ABCD"]
    lobby.change_setting(host, "map", 2)
    lobby.change_setting(host, "barrows", 1)
    lobby.start(host)
    lobby.weather.begin("fog")
    lobby.weather.depth = 4
    full = lobby.settings["imposterVision" if host.imposter else "vision"]
    assert lobby.vision(host) < full
    host.x, host.y = lobby.map.data["barrows"]["brothers"]["Dharok"]["stairs"]
    if not lobby.hunt.below(host):
        host.y += 1
    assert lobby.hunt.below(host) and lobby.vision(host) == full
    assert lobby.state_for(host)["weather"] is None


def test_it_can_last_all_round_with_another_after_a_meeting():
    lobby, players = started()
    lobby.settings.update(weather=2, boss=0)
    seen = []
    for _ in range(6):
        lobby.tick()
        kind = lobby.weather.kind
        seen.append(kind)
        for _ in range(200):
            lobby.tick()
            assert lobby.weather.kind == kind
        assert lobby.weather.depth == KINDS[kind]
        assert lobby.state_for(players[1])["weather"] == {"kind": kind, "depth": 1, "seconds": None, "flash": lobby.weather.flash}
        lobby._call_meeting("x")
        assert lobby.weather.kind is None
        lobby._resume()
    assert all(a != b for a, b in zip(seen, seen[1:]))


def test_lightning_shows_everything_without_a_roof_for_one_tick():
    lobby, (_, a, b, c, *_) = in_weather("rain", boss=0)
    lobby.weather.strike = 99
    a.x, a.y = next(iter(lobby.map.outdoors & set(lobby.map._anywhere())))
    far = [t for t in lobby.map._anywhere() if abs(t[0] - a.x) + abs(t[1] - a.y) > 25]
    b.x, b.y = next(t for t in far if t in lobby.map.outdoors)
    c.x, c.y = next(t for t in far if t in lobby.map.inside)
    ids = lambda: {p["id"] for p in lobby.state_for(a)["players"]}
    lobby.tick()
    assert not {b.id, c.id} & ids()
    lobby.weather.strike = 1
    lobby.tick()
    assert lobby.state_for(a)["weather"]["flash"] and b.id in ids() and c.id not in ids()
    assert b.tile not in lobby.sight(a)  # Only to look at. Nothing reaches any further.
    lobby.settings["roofs"] = 0
    assert c.id in ids()
    lobby.tick()
    assert not lobby.state_for(a)["weather"]["flash"] and not {b.id, c.id} & ids()


def test_only_rain_has_lightning_and_not_too_often():
    random.seed(1)
    sky, last = Weather(), None
    for kind in KINDS:
        sky.begin(kind, all_round=True)
        flashes = [n for n in range(2000) if sky.tick(True) is None and sky.flash]
        assert bool(flashes) == (kind == "rain")
        assert all(b - a >= weather.STRIKES[0] for a, b in zip(flashes, flashes[1:]))


def test_footprints_in_the_rain_are_nobodys_and_fade():
    lobby, (_, a, b, *_) = in_weather("rain", boss=0)
    lobby.weather.strike = 99
    here, there = next((t, (t[0] + 1, t[1])) for t in sorted(lobby.map.outdoors) if all((t[0] + n, t[1]) in lobby.map.outdoors and lobby.map.is_open(t[0] + n, t[1]) for n in range(3)))
    a.x, a.y = b.x, b.y = here
    a.running = False
    lobby.walk(a, *there)
    lobby.tick()
    assert lobby.state_for(b)["tracks"] == [[*here, 1, 0, 0]]
    b.alive = False  # Ghosts leave none.
    lobby.walk(b, *there)
    for n in range(1, 15):
        lobby.tick()
        assert lobby.state_for(a)["tracks"] == [[*here, 1, 0, n]]
    lobby.tick()
    assert lobby.state_for(a)["tracks"] == []


def test_no_footprints_indoors_or_when_it_is_dry():
    for kind, inside in (("rain", True), ("fog", False)):
        lobby, (_, a, *_) = in_weather(kind, boss=0)
        spots = set(lobby.map.inside) if inside else lobby.map.outdoors
        a.x, a.y = next(t for t in sorted(spots) if lobby.map.is_open(*t) and (t[0] + 1, t[1]) in spots and lobby.map.is_open(t[0] + 1, t[1]))
        lobby.walk(a, a.x + 1, a.y)
        lobby.tick()
        assert a.steps and lobby.tracks == []
