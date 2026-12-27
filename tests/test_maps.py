"""What every map needs, for the game to work on it."""

import re
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import game
from game import MAPS, SABOTAGES, TRAPDOORS, GameError, Lobby, apart

STATIC = Path(__file__).parents[1] / "static"


def open_tiles(m):
    return {(x, y) for y in range(m.height) for x in range(m.width) if m.is_open(x, y)}


def test_the_host_chooses_the_map():
    lobby = Lobby("TEST", MAPS[0])
    a, b = lobby.join("A"), lobby.join("B")
    with pytest.raises(GameError, match="host"):
        lobby.change_setting(b, "map", 1)
    b.x, b.y = 23, 30
    lobby.do_emote(b, "wave")
    lobby.change_setting(a, "map", 1)
    assert lobby.map is MAPS[1] and not b.emote
    assert [p.tile for p in (a, b)] == MAPS[1].spawns[:2]
    for bad in (len(MAPS), -1, "1", True, None):
        lobby.change_setting(a, "map", bad)
    assert lobby.map is MAPS[1] and lobby.state_for(b)["settings"]["map"] == 1
    lobby._to_lobby()
    assert lobby.map is MAPS[1]
    assert len(game.SETTINGS["map"]["choices"]) == len(MAPS)


@pytest.mark.parametrize("m", [m for m in MAPS if not (m.barrows or m.arena)], ids=["town", "wilderness", "prifddinas"])  # The others have test_barrows.py and test_arena.py.
class TestEveryMap:
    def test_its_rows_are_even_and_nobody_can_leave_or_get_stuck(self, m):
        assert {len(row) for row in m.floor + m.objects} == {m.width} and len(m.floor) == len(m.objects)
        tiles = open_tiles(m)
        assert all(0 < x < m.width - 1 and 0 < y < m.height - 1 for x, y in tiles)
        assert set(m._anywhere()) == tiles
        assert len(set(m.spawns)) == 10 and set(m.spawns) <= tiles and len({m.room_at(*s) for s in m.spawns}) == 1

    def test_everything_on_it_can_be_used(self, m):
        spots = [spot for places in [*m.stations.values(), *m.repairs.values(), m.tables, m.pools, m.orbs, [m.bell]] for spot in places]
        assert all(m.stations.values()) and m.tables
        for spot in spots:
            end = (m.path_beside(m.spawns[0], spot) or [m.spawns[0]])[-1]
            assert apart(end, spot) <= 1 and spot in m.sight_from(*end, 1), spot

    def test_the_dragon_can_always_be_stopped(self, m):
        assert len(m.repairs["dragon"]) == len(m.repairs["lights"]) == 2
        for spot in m.repairs["dragon"]:
            assert open_tiles(m) <= set(m.within_steps(spot, SABOTAGES["dragon"]["time"] - 1))

    def test_it_has_three_energy_pools_well_apart(self, m):
        assert len(m.pools) == 3 and not any(m.room_at(*spot) for spot in m.pools)
        assert min(apart(a, b) for a in m.pools for b in m.pools if a != b) >= 15

    def test_the_magic_ball_is_in_the_bank(self, m):
        assert [m.room_at(*spot) for spot in m.orbs] == [m.room_at(*m.spawns[0])]

    def test_trapdoors_join_different_places(self, m):
        assert len(m.trapdoors) == 2 * len(TRAPDOORS)
        for a, b in m.trapdoors.items():
            assert m.trapdoors[b] == a and m.room_at(*a) and m.room_at(*b) and m.room_at(*a) != m.room_at(*b)

    def test_the_page_can_draw_and_sound_all_of_it(self, m):
        art = (STATIC / "mapart.js").read_text(encoding="utf-8")
        sounds = (STATIC / "sounds.js").read_text(encoding="utf-8")
        surfaces = "".join(re.findall(r'^  [A-Z][a-z]+: "(.*?)",$', sounds, re.M))
        floors = re.findall(r'^  "?(.)"?: \["#', art, re.M)
        assert set("".join(m.floor)) <= set(floors)
        assert {m.floor[y][x] for x, y in open_tiles(m)} <= set(surfaces)
        for kind in set("".join(m.objects)) - set(" #^_" + TRAPDOORS):
            assert re.search(rf'^  "?{re.escape(kind)}"?[(:]', art, re.M), kind
        for b in m.buildings:
            assert re.search(rf'^  "?{re.escape(b["name"])}"?: \{{ color', art, re.M), b["name"]


def test_no_name_is_used_twice_in_the_page():
    # The scripts share one space, where a second function quietly replaces the first.
    names = [
        name
        for script in (Path(__file__).parent.parent / "static").glob("*.js")
        for name in re.findall(r"^(?:async )?(?:function|const|let|class) (\w+)", script.read_text("utf-8"), re.M)
    ]
    assert len(names) > 100
    assert sorted({name for name in names if names.count(name) > 1}) == []
