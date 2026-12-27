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
    for reach in range(3, 12):
        assert NEAREST <= sky.dims(reach) <= reach


def test_the_building_you_are_in_stays_in_view_and_lights_out_still_wins():
    lobby, (_, skiller, *_) = in_weather("fog")
    inside = lobby.map.inside[skiller.tile]
    assert inside <= lobby.sight(skiller)
    lobby.sabotage = "lights"
    assert lobby.vision(skiller) == 2


@pytest.mark.parametrize("n, kind", enumerate([None, *KINDS]))
def test_what_the_host_picks_lasts_the_whole_game(n, kind):
    lobby = Lobby("TEST", MAPS[0])
    host, *_ = players = [lobby.join(name) for name in "ABCDE"]
    assert lobby.settings["weather"] == 0
    for setting, value in (("weather", n), ("boss", 0), ("imposters", 1)):
        lobby.change_setting(host, setting, value)
    assert lobby.weather.kind is None and lobby.state_for(host)["weather"] is None
    lobby.start(host)
    said = [line["text"] for line in host.inbox]
    assert [text in said for text in weather.COMING.values()] == [k == kind for k in KINDS]
    for _ in range(3):
        for _ in range(150):
            view = lobby.state_for(host)["weather"]
            assert (view and view["kind"]) == kind
            assert lobby.vision(host) == lobby.settings["vision"] - KINDS.get(kind, 0)
            lobby.tick()
        lobby._call_meeting("Someone rang the bell!")
        assert lobby.state_for(host)["weather"] is None  # Nothing to see but the votes
        lobby._resume()
    lobby._finish("adventurers", "x")
    lobby.play_again(host)
    assert lobby.weather.kind is None and lobby.vision(host) == lobby.settings["vision"]
    assert players[0].alive


@pytest.mark.parametrize("settings", [{"map": 4}, {"map": 2, "barrows": 0}])
def test_none_in_the_arena_or_the_race(settings):
    lobby = Lobby("TEST", MAPS[0])
    host, _ = lobby.join("A"), lobby.join("B")
    for name, value in {**settings, "weather": 1}.items():
        lobby.change_setting(host, name, value)
    if lobby.arena:
        lobby.pick_team(host, host.id, 1)
        lobby.pick_team(host, 2, 2)
    lobby.start(host)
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
    full = lobby.settings["imposterVision" if host.imposter else "vision"]
    assert lobby.vision(host) < full
    host.x, host.y = lobby.map.data["barrows"]["brothers"]["Dharok"]["stairs"]
    if not lobby.hunt.below(host):
        host.y += 1
    assert lobby.hunt.below(host) and lobby.vision(host) == full
    assert lobby.state_for(host)["weather"] is None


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
        sky.begin(kind)
        flashes = [n for n in range(2000) if sky.tick() is None and sky.flash]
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
    for n in range(1, 5):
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
