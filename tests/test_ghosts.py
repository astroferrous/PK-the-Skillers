"""What the dead can do that the living can't."""

import sys
from collections import Counter
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import progress
from game import MAPS, TASKS, Lobby, apart
from test_rules import started


def with_ghost(n=0):
    lobby = Lobby("TEST", MAPS[0])
    host, *_ = [lobby.join(name) for name in "ABCDEF"]
    for name, value in (("map", n), ("barrows", 1), ("boss", 0), ("imposters", 1)):
        if name != "barrows" or n == 2:
            lobby.change_setting(host, name, value)
    lobby.start(host)
    ghost, living = [p for p in lobby.players.values() if not p.imposter][:2]
    ghost.alive = False
    return lobby, ghost, living


def go(lobby, p, ticks=200):
    crossed = []
    for _ in range(ticks):
        lobby.tick()
        crossed += [tuple(t) for t in p.steps]
        if not p.steps and not p.path and not p.errand:
            break
    return crossed


@pytest.mark.parametrize("n", [0, 1, 2, 3])
def test_ghosts_walk_straight_through_anything_and_the_living_do_not(n):
    lobby, ghost, living = with_ghost(n)
    m = lobby.map
    high = m.barrows["areas"][0][3] if m.barrows else m.height
    for corner in ((0, 0), (m.width - 1, high - 1), (m.width - 1, 0), (0, high - 1)):
        start = ghost.tile
        lobby.walk(ghost, *corner)
        crossed = go(lobby, ghost)
        assert ghost.tile == corner
        assert len(crossed) == apart(start, corner)  # Not a step out of the way
        lobby.walk(living, *corner)
        assert all(m.is_open(*tile) for tile in go(lobby, living, 60))
    assert lobby.state_for(living)["you"]["alive"]
    assert ghost.id not in [p["id"] for p in lobby.state_for(living)["players"]]


def test_they_end_up_back_on_their_feet():
    lobby, ghost, _ = with_ghost()
    lobby.walk(ghost, 0, 0)
    go(lobby, ghost)
    assert not lobby.map.is_open(*ghost.tile)
    lobby._call_meeting("x")
    lobby._resume()
    assert lobby.map.is_open(*ghost.tile)
    lobby.walk(ghost, 0, 0)
    go(lobby, ghost)
    lobby._finish("adventurers", "x")
    lobby.play_again(lobby.players[lobby.host])
    assert lobby.map.is_open(*ghost.tile) and ghost.alive
    x, y = ghost.tile
    lobby.walk(ghost, 0, 0)
    assert all(lobby.map.is_open(*tile) for tile in go(lobby, ghost))


@pytest.mark.parametrize("n", [0, 1, 3])
def test_they_can_use_the_magic_ball_and_the_map_table(n):
    lobby, ghost, living = with_ghost(n)
    lobby.go_and_do(ghost, "orb", *lobby.map.orbs[0])
    go(lobby, ghost)
    you = lobby.state_for(ghost)["you"]
    assert {v["id"]: v["alive"] for v in you["vitals"]} == {p.id: p is not ghost for p in lobby.players.values()}
    lobby.go_and_do(ghost, "table", *lobby.map.tables[0])
    go(lobby, ghost)
    you = lobby.state_for(ghost)["you"]
    assert you["vitals"] is None and sum(you["table"].values()) >= 1
    lobby._call_meeting("x")
    assert lobby.state_for(ghost)["you"]["table"] is None and not lobby.state_for(ghost)["you"]["canTable"]


def test_they_still_get_to_their_tasks():
    lobby, ghost, _ = with_ghost()
    for kind, spots in lobby.map.stations.items():
        lobby.go_and_do(ghost, "task", *spots[0])
        go(lobby, ghost)
        assert apart(ghost.tile, spots[0]) <= 1, kind


def test_they_can_follow_each_other_and_do_little_else():
    lobby, ghost, living = with_ghost()
    ghost.x, ghost.y = 1, 1
    lobby.follow(ghost, living.id)
    for _ in range(60):
        lobby.tick()
    assert apart(ghost.tile, living.tile) == 1
    ghost.x, ghost.y = next((x, y) for x, y in lobby.map.pools)
    assert not lobby.at_pool(ghost) and not lobby.at_bell(ghost)


def test_underground_they_stay_underground():
    lobby, ghost, _ = with_ghost(2)
    ghost.x, ghost.y = lobby.map.barrows["brothers"]["Dharok"]["stairs"]
    lobby.walk(ghost, 5, 5)
    go(lobby, ghost)
    area = next(a for a in lobby.map.barrows["areas"][1:] if a[0] <= ghost.x < a[0] + a[2] and a[1] <= ghost.y < a[1] + a[3])
    assert area and ghost.tile == (max(5, area[0]), area[1])


def finish(lobby, p, times):
    """Finish parts of tasks, whichever come next"""
    for _ in range(times):
        task = next(t for t in p.tasks if lobby.next_part(p, t))
        p.task = Done(lobby.next_part(p, task))
        lobby._finish_task_if_done(p)


class Done:
    finished = True

    def __init__(self, kind):
        self.kind = kind

    def view(self):
        return {"kind": self.kind}


def test_tasks_done_as_a_ghost_earn_the_spooky_and_the_ghostly_robes():
    lobby, ghost, living = with_ghost()
    lobby.players[max(lobby.players)].skills = progress.none()
    for p in (ghost, living):
        p.skills = progress.none()
        p.tasks = [t for t in TASKS]
        p.parts_done = Counter()
    for n in range(1, 11):
        finish(lobby, living, 1)
        assert progress.may_wield(ghost.skills, "title", "spooky") == (n > 3)
        assert not progress.may_wield(ghost.skills, "body", "ghostly")
        finish(lobby, ghost, 1)
        assert progress.count_of(ghost.skills, "ghostTasks") == n
    said = [line["text"] for line in ghost.inbox]
    assert any('title "the Spooky"' in text for text in said) and any("Ghostly robes" in text for text in said)
    assert progress.may_wield(ghost.skills, "body", "ghostly") and not progress.may_wield(ghost.skills, "hat", "ghostly")
    assert progress.count_of(living.skills, "ghostTasks") == 0  # Only the dead
    assert progress.wield(progress.bare(), "body", "ghostly") == {**progress.bare(), "body": "ghostly"}
