"""The puzzles on doors in the Barrows tunnels, and Dharok's greataxe."""

import random
import re
from pathlib import Path

import pytest
from test_barrows import MAP, PLACE, go, racing
from test_hunt import finish_routes, hunting

import doors
import progress
from bots import Bot

STATIC = Path(__file__).parents[1] / "static"


def inside(lobby, player):
    lobby.crypts.runners[player.id].inside = True
    lobby.crypts.send(player, lobby.crypts.entry)


def at_door(lobby, player, door):
    """Put them next to a door, on either side of it that is open floor."""
    x, y = door[0]
    player.x, player.y = next(t for t in ((x - 1, y), (x, y - 1)) if MAP.is_open(*t))
    lobby.crypts.runners[player.id].inside = True


def test_every_puzzle_has_one_right_answer_that_goes_on_the_same_way():
    random.seed(4)
    for _ in range(3000):
        puzzle = doors.Puzzle(((0, 0),))
        right = puzzle.choices[puzzle.answer]
        assert len({str(c) for c in puzzle.choices}) == doors.CHOICES
        a, b, c = puzzle.shown
        for key in right:
            if key == "dark":
                assert right[key] == b[key] and a[key] == c[key]
            else:
                step = b[key] - a[key]
                assert (c[key] - b[key] - step) % 8 == 0 and (right[key] - c[key] - step) % 8 == 0
        assert sum(len({p[key] for p in puzzle.shown}) > 1 for key in right) >= 2


def test_the_door_to_the_chest_always_has_one_and_so_does_one_on_the_way():
    lobby, (a,) = racing()
    for _ in range(300):
        lobby.race.lock()
        tiles = [t for door in lobby.race.puzzles for t in door]
        assert 2 <= len(lobby.race.puzzles) <= 3 and len(set(tiles)) == len(tiles)
        assert not set(tiles) & lobby.race.locked
        way = MAP.find_path(lobby.race.entry, tuple(PLACE["chest"][0]), lobby.race.locked)
        assert sum(any(t in way for t in door) for door in lobby.race.puzzles) == 2


def test_walking_into_a_door_brings_up_its_puzzle_and_solving_it_lets_you_on():
    lobby, (a,) = racing()
    door = lobby.race.puzzles[0]
    at_door(lobby, a, door)
    start, far = a.tile, tuple(2 * d - s for d, s in zip(door[0], a.tile))
    lobby.walk(a, *far)
    lobby.tick()
    runner = lobby.race.runners[a.id]
    assert runner.puzzle and a.tile == start
    lobby.answer_door(a, (runner.puzzle.answer + 1) % 3)
    assert runner.puzzle.wrong == 1 and runner.puzzle.wait
    lobby.answer_door(a, runner.puzzle.answer)  # Too soon
    assert not runner.solved
    for _ in range(doors.STUCK):
        lobby.tick()
    for nonsense in (True, "1", -1, 3, [], 0.0):
        lobby.answer_door(a, nonsense)
    assert runner.puzzle.wrong == 1 and not runner.solved
    lobby.answer_door(a, runner.puzzle.answer)
    lobby.tick()
    lobby.tick()
    assert a.tile == far and set(door) <= runner.solved and runner.puzzle is None


def test_stepping_back_or_walking_off_puts_it_away():
    lobby, (a,) = racing()
    at_door(lobby, a, lobby.race.puzzles[0])
    here, runner = a.tile, lobby.race.runners[a.id]
    go_to = lobby.crypts.near(a)[0]
    assert go_to[0] == "puzzle"
    lobby.go_and_do(a, "puzzle", *go_to[1])
    lobby.tick()
    assert runner.puzzle and not lobby.crypts.near(a)
    lobby.answer_door(a, None)
    lobby.tick()
    assert runner.puzzle is None and a.tile == here
    lobby.crypts.do(a, "puzzle")
    away = next(t for t in MAP.within_steps(here, 2, lobby.race.shut_to(a)) if t != here)
    lobby.walk(a, *away)
    lobby.tick()
    assert runner.puzzle is None


def test_doors_are_your_own_in_a_race_but_shared_with_pkers_about():
    lobby, (a, b) = racing(2)
    at_door(lobby, a, lobby.race.puzzles[0])
    lobby.race.do(a, "puzzle")
    lobby.answer_door(a, lobby.race.runners[a.id].puzzle.answer)
    assert lobby.race.shut_to(a) < lobby.race.shut_to(b)
    lobby, _, good = hunting()
    at_door(lobby, good[0], lobby.hunt.puzzles[0])
    lobby.hunt.do(good[0], "puzzle")
    lobby.answer_door(good[0], lobby.hunt.runners[good[0].id].puzzle.answer)
    assert lobby.hunt.shut_to(good[0]) == lobby.hunt.shut_to(good[1])
    assert not set(lobby.hunt.puzzles[0]) & lobby.hunt.shut_to(good[1])


def test_nobody_is_told_the_answer_or_of_doors_they_have_not_seen():
    lobby, (a, b) = racing(2)
    inside(lobby, a)
    lobby.tick()
    you = lobby.state_for(a)["race"]["you"]
    assert {tuple(t) for t in you["puzzles"]} <= lobby.sight(a) and you["puzzle"] is None
    at_door(lobby, a, lobby.race.puzzles[0])
    lobby.race.do(a, "puzzle")
    you = lobby.state_for(a)["race"]["you"]
    assert set(you["puzzle"]) == {"shown", "choices", "stuck", "wrong"}
    assert lobby.state_for(b)["race"]["you"]["puzzle"] is None and lobby.state_for(b)["race"]["you"]["puzzles"] == []


def test_bots_find_the_chest_through_the_doors():
    random.seed(3)
    lobby, bad, good = hunting(5)
    me = good[0]
    for p in good[1:] + bad:
        p.alive = p is bad[0]
    good[1].alive = True  # So that it is not over yet
    bad[0].kill_wait = 10**6
    finish_routes(lobby, good)
    lobby.play_ticks = 0
    me.bot = Bot(lobby.crew, me)
    for _ in range(900):
        lobby.tick()
        if lobby.phase == "over":
            break
    assert lobby.win_reason == f"{me.name} opened the chest."


@pytest.mark.parametrize("alive", [True, False])
def test_surviving_the_barrows_with_pkers_earns_the_greataxe(alive):
    lobby, bad, good = hunting()
    good[0].alive = alive
    lobby._finish("adventurers", "Test")
    assert progress.may_wield(good[0].skills, "weapon", "greataxe") == alive
    assert progress.may_wield(bad[0].skills, "weapon", "greataxe")
    assert progress.wield({"weapon": None, "shield": "defender", "cape": 0}, "weapon", "greataxe")["shield"] is None


def test_a_race_or_another_map_does_not():
    lobby, (a,) = racing()
    lobby.win_race(a)
    assert not progress.may_wield(a.skills, "weapon", "greataxe")
    from test_bots import with_bots

    lobby, me = with_bots()
    lobby._finish("adventurers", "Test")
    assert not progress.may_wield(me.skills, "weapon", "greataxe")


def test_progress_saved_before_the_greataxe_still_counts():
    old = [3] * (len(progress.none()) - 1)
    assert progress.read(progress.sign(old)) == [*old, 0]


def test_the_page_can_draw_it():
    gear = (STATIC / "gear.js").read_text(encoding="utf-8")
    assert re.search(r"^  greataxe: \{$", gear, re.M)
    assert re.search(r"bothHands", gear.split("greataxe: {")[1][:120])
