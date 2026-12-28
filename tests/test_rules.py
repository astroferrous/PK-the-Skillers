import json
import random
import sys
from pathlib import Path
from types import SimpleNamespace

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import boss
import game
import progress
from game import TASKS, GameError, GameMap, Lobby, apart

MAP = GameMap.load()
OPEN = [(x, y) for y in range(MAP.height) for x in range(MAP.width) if MAP.is_open(x, y)]


def started(count=5, imposters=(0,)):
    """A game in play with chosen imposters and no opening wait."""
    lobby = Lobby("TEST", MAP)
    players = [lobby.join(f"P{i}") for i in range(count)]
    lobby.start(players[0])
    for i, p in enumerate(players):
        p.imposter = i in imposters
        p.kill_wait = 0
    lobby.bell_wait = 0
    return lobby, players


def put(player, x, y):
    assert MAP.is_open(x, y)
    player.x, player.y = x, y


def spread(players):
    """Out of reach and sight of each other."""
    for p, tile in zip(players, [(24, 25), (6, 7), (40, 7), (8, 27), (40, 28), (20, 7), (12, 34)]):
        if MAP.is_open(*tile):
            put(p, *tile)


@pytest.mark.parametrize("count,imposters", [(4, 1), (6, 1), (7, 2), (10, 2)])
def test_start_picks_imposters(count, imposters):
    lobby = Lobby("TEST", MAP)
    players = [lobby.join(f"P{i}") for i in range(count)]
    lobby.start(players[0])
    assert sum(p.imposter for p in players) == imposters
    assert lobby.phase == "play"


def test_only_the_host_starts_and_only_with_enough_players():
    lobby = Lobby("TEST", MAP)
    a, b, c = (lobby.join(n) for n in "ABC")
    with pytest.raises(GameError, match="at least"):
        lobby.start(a)
    lobby.join("D")
    with pytest.raises(GameError, match="host"):
        lobby.start(b)
    lobby.leave(a)
    assert lobby.host == b.id


def test_late_arrivals_watch_as_ghosts_and_play_the_next_game():
    lobby, (imp, a, *_) = started()
    total = lobby.task_progress()[1]
    late = lobby.join("Late")
    assert late.watching and not late.alive and not late.imposter and late.tasks == []
    assert lobby.task_progress()[1] == total  # The task bar is unchanged
    state = lobby.state_for(late)
    assert len(state["players"]) == 6 and all(r["imposter"] is None for r in state["roster"])
    assert next(r for r in lobby.state_for(a)["roster"] if r["id"] == late.id)["watching"]
    assert late.id not in {p["id"] for p in lobby.state_for(a)["players"]}
    for act in (lobby.report, lobby.ring_bell, lobby.kill, lobby.repair, lobby.open_task):
        act(late)
    a.inbox = []
    lobby.chat(late, "it was P0")
    assert not a.inbox
    lobby.leave(imp)
    assert lobby.winner == "adventurers"
    assert late.id not in {p["id"] for p in lobby.state_for(a)["summary"]["players"]}
    lobby.play_again(a)
    assert late.alive and not late.watching
    lobby.start(a)
    assert late.tasks and lobby.task_progress()[1] == total


def test_a_dropped_player_can_come_back_to_the_same_place():
    lobby, (imp, a, *_) = started()
    a.parts_done[a.tasks[0]] = 1
    put(a, 24, 26)
    lobby.walk(a, 24, 34)
    lobby.drop(a)
    for _ in range(game.AWAY_IN_GAME - 1):
        lobby.tick()
    assert a.tile == (24, 26) and next(r for r in lobby.state_for(imp)["roster"] if r["id"] == a.id)["away"]
    for wrong in ("", None, 5, "x", imp.key + "x"):
        with pytest.raises(GameError, match="too long"):
            lobby.come_back(wrong)
    assert lobby.come_back(a.key) is a and a.away is None and a.parts_done.total() == 1
    for _ in range(5):
        lobby.tick()
    lobby.drop(a)
    for _ in range(game.AWAY_IN_GAME):
        lobby.tick()
    assert a.id not in lobby.players
    with pytest.raises(GameError, match="too long"):
        lobby.come_back(a.key)


def test_nobody_waits_for_a_dropped_player():
    lobby, (imp, a, b, c, d) = meeting()
    for p in (imp, a, b, c):
        lobby.vote(p, None)
    assert lobby.phase == "meeting"
    lobby.drop(d)
    assert lobby.phase == "result"
    lobby = Lobby("TEST", MAP)
    players = [lobby.join(f"P{i}") for i in range(5)]
    lobby.drop(players[0])
    assert lobby.host == players[1].id
    lobby.start(players[1])
    assert players[0].id not in lobby.players and len(lobby.players) == 4


def test_keys_are_secret():
    lobby, players = started()
    text = json.dumps([lobby.state_for(p) for p in players])
    assert len({p.key for p in players}) == 5 and not any(p.key in text for p in players)


def test_the_whole_building_is_in_view_except_in_the_dark():
    lobby, (imp, a, *_) = started()
    lobby.settings["vision"] = lobby.settings["imposterVision"] = 3
    for b in MAP.buildings:
        everything = {(x, y) for x in range(b["left"], b["right"] + 1) for y in range(b["top"], b["bottom"] + 1)}
        for tile in everything & set(OPEN):
            for p in (imp, a):
                put(p, *tile)
                assert everything <= lobby.sight(p)
                rows = lobby.state_for(p)["sight"]
                reach = (len(rows) - 1) // 2
                assert {(x + p.x - reach, y + p.y - reach) for y, row in enumerate(rows) for x, c in enumerate(row) if c == "1"} == lobby.sight(p)
    put(a, 18, 14)
    put(imp, 29, 21)
    assert lobby.can_see(a, imp) and lobby.can_see(imp, a)
    lobby.sabotage = "lights"
    assert not lobby.can_see(a, imp) and lobby.can_see(imp, a)
    lobby.sabotage = None
    put(a, 24, 24)  # Outside, so back to normal
    assert lobby.sight(a) == MAP.sight_from(24, 24, 3)


def teleblocked(place="Bank"):
    lobby, players = started()
    lobby.sabotage_wait = 0
    lobby.start_sabotage(players[0], "teleblock", place)
    assert lobby.teleblock == place
    return lobby, players


def test_teleblocked_doors_hold_people_until_they_open():
    lobby, (imp, a, b, c, d) = teleblocked()
    put(a, 23, 20)
    put(d, 23, 21)
    d.alive = False
    for p in (a, d):
        lobby.walk(p, 23, 26)
    for _ in range(4):
        lobby.tick()
    assert a.tile == (23, 21) and lobby.state_for(a)["you"]["blocked"]
    assert d.tile == (23, 26)  # Ghosts go through
    for _ in range(game.TELEBLOCK_LENGTH):
        lobby.tick()
    assert a.tile == (23, 26) and lobby.teleblock is None and not a.blocked


def test_teleblocks_keep_kills_out_and_only_show_to_those_who_can_see_them():
    lobby, (imp, a, b, *others) = teleblocked()
    for p in others:
        put(p, 40, 28)
    lobby.settings["killReach"] = 3
    put(imp, 23, 21)
    put(a, 23, 23)
    put(b, 6, 7)
    assert lobby.kill_target(imp) is None
    assert lobby.state_for(a)["teleblock"] and lobby.state_for(b)["teleblock"] is None
    assert len(lobby.state_for(imp)["teleblock"]["doors"]) == len(MAP.doors["Bank"])
    lobby.start_sabotage(imp, "dragon")
    assert lobby.sabotage is None  # They share a wait
    lobby._call_meeting("Test")
    assert lobby.teleblock is None


def test_bad_teleblocks_are_ignored():
    lobby, (imp, a, *_) = started()
    lobby.sabotage_wait = 0
    for player, place in [(a, "Bank"), (imp, None), (imp, "Nowhere"), (imp, ["Bank"]), (imp, "East tower")]:
        lobby.start_sabotage(player, "teleblock", place)
        assert lobby.teleblock is None and lobby.sabotage_wait == 0


def test_the_map_table_counts_people_and_bodies_but_names_nobody():
    lobby, (imp, a, b, c, d) = started()
    put(a, 19, 23)
    put(b, 6, 7)
    put(c, 7, 7)
    put(d, 24, 26)  # Not in a room
    put(imp, 6, 8)
    assert lobby.state_for(a)["you"]["canTable"] and not lobby.state_for(b)["you"]["canTable"]
    lobby.look_at_table(b, True)
    lobby.look_at_table(a, True)
    assert lobby.state_for(b)["you"]["table"] is None
    counts = {"Map room": 1, "Kitchen": 3}
    assert lobby.state_for(a)["you"]["table"] == counts
    lobby.kill(imp)
    assert len(lobby.bodies) == 1 and lobby.state_for(a)["you"]["table"] == counts  # No clue
    lobby.walk(a, 24, 24)
    lobby.tick()
    assert lobby.state_for(a)["you"]["table"] is None


def test_kill_needs_role_reach_and_cooldown():
    lobby, (imp, a, b, c, d) = started()
    spread([imp, a, b, c, d])
    lobby.kill(imp)  # Nobody near
    assert a.alive
    put(a, 24, 26)
    lobby.kill(a)  # Not an imposter
    assert imp.alive
    imp.kill_wait = 1
    lobby.kill(imp)
    assert a.alive
    imp.kill_wait = 0
    lobby.kill(imp)
    assert not a.alive and [body.id for body in lobby.bodies] == [a.id]
    put(b, 24, 24)
    lobby.kill(imp)  # Cooling down again
    assert b.alive


def test_no_kills_through_walls_or_of_other_imposters():
    lobby, players = started(8, imposters=(0, 1))
    imp, ally, victim = players[:3]
    spread(players[2:7])
    put(players[7], 31, 34)
    put(imp, 18, 14)
    put(ally, 18, 15)
    lobby.kill(imp)
    assert ally.alive
    put(imp, 22, 21)
    put(victim, 23, 22)  # In the doorway, round the corner of the wall
    lobby.kill(imp)
    assert victim.alive


def test_report_starts_a_meeting_and_reveals_the_dead():
    lobby, (imp, a, b, c, d) = started()
    spread([imp, a, b, c, d])
    put(a, 24, 26)
    lobby.kill(imp)
    lobby.report(c)  # Too far away
    assert lobby.phase == "play"
    assert not any(r["out"] for r in lobby.state_for(c)["roster"])
    put(b, 24, 27)
    lobby.report(b)
    assert lobby.phase == "meeting" and "P1" in lobby.meeting
    assert [r["id"] for r in lobby.state_for(c)["roster"] if r["out"]] == [a.id]
    before = c.tile
    lobby.walk(c, 23, 25)
    lobby.tick()
    assert c.tile == before


def test_bell_works_once_each_and_after_a_wait():
    lobby, (imp, a, *_) = started()
    lobby.ring_bell(a)  # Not at the bell
    assert lobby.phase == "play"
    put(a, 25, 26)
    lobby.bell_wait = 1
    lobby.ring_bell(a)
    assert lobby.phase == "play"
    lobby.bell_wait = 0
    lobby.ring_bell(a)
    assert lobby.phase == "meeting"
    lobby._resume()
    lobby.bell_wait = 0
    put(a, 25, 26)
    lobby.ring_bell(a)
    assert lobby.phase == "play"


def meeting(count=5, imposters=(0,)):
    lobby, players = started(count, imposters)
    lobby._call_meeting("Test")
    lobby._open_vote()
    return lobby, players


def test_voting_out_the_imposter_wins():
    lobby, (imp, a, b, c, d) = meeting()
    for p in (a, b, c):
        lobby.vote(p, imp.id)
    lobby.vote(a, d.id)  # Votes are final
    lobby.vote(imp, a.id)
    assert lobby.phase == "meeting"
    lobby.vote(d, None)
    assert lobby.phase == "result" and not imp.alive
    for _ in range(game.VOTES_SHOWN):  # Nobody is told the role yet
        state = lobby.state_for(a)
        assert state["scene"] is None and "PKer" not in json.dumps([state["result"], a.inbox])
        lobby.tick()
    assert lobby.state_for(a)["scene"] == {"name": "P0", "outfit": 0, "gear": progress.bare(), "verdict": "P0 was a PKer."}
    assert "was a PKer" in a.inbox[-1]["text"]
    for _ in range(game.SCENE_LENGTH):
        assert lobby.phase == "result"
        lobby.tick()
    assert (lobby.phase, lobby.winner) == ("over", "adventurers")


def test_the_scene_goes_on_if_the_thrown_out_player_leaves():
    lobby, (imp, a, b, c, d) = meeting()
    for p in (imp, a, b, c, d):
        lobby.vote(p, d.id)
    lobby.leave(d)
    for _ in range(game.VOTES_SHOWN):
        lobby.tick()
    assert lobby.state_for(a)["scene"]["verdict"] == "P4 was not a PKer."
    for _ in range(game.SCENE_LENGTH):
        lobby.tick()
    assert lobby.phase == "play" and lobby.state_for(a)["scene"] is None


def test_ties_and_skips_throw_nobody_out():
    lobby, (imp, a, b, c, d) = meeting()
    for voter, target in [(imp, a), (a, imp), (b, imp), (c, a)]:
        lobby.vote(voter, target.id)
    lobby.vote(d, None)
    assert lobby.phase == "result" and a.alive and imp.alive
    for _ in range(game.RESULT_LENGTH):
        lobby.tick()
    assert lobby.phase == "play" and imp.kill_wait == game.ticks(24)

    lobby, players = meeting()
    for _ in range(game.ticks(45)):  # Nobody votes at all
        lobby.tick()
    assert lobby.phase == "result" and all(p.alive for p in players)


def test_bad_votes_do_not_count():
    lobby, (imp, a, b, c, d) = meeting()
    a.alive = False
    lobby.vote(a, imp.id)
    for bad in (a.id, 999, "1", True, [1]):
        lobby.vote(b, bad)
    assert not lobby.votes


def test_imposters_win_when_they_match_the_adventurers():
    lobby, (imp, a, b, c) = started(4)
    for victim in (a, b):
        spread([imp, a, b, c])
        put(victim, 24, 26)
        imp.kill_wait = 0
        lobby.kill(imp)
    assert (lobby.phase, lobby.winner) == ("over", "imposters")


def test_leaving_can_end_the_vote_or_the_game():
    lobby, (imp, a, b, c, d) = meeting()
    for p in (imp, a, b, c):
        lobby.vote(p, None)
    lobby.leave(d)
    assert lobby.phase == "result"
    lobby, (imp, *_) = started()
    lobby.leave(imp)
    assert lobby.winner == "adventurers"


def test_votes_for_someone_who_left_can_be_cast_again():
    lobby, (imp, a, b, c, d) = meeting()
    lobby.vote(a, b.id)
    lobby.leave(b)
    assert a.id not in lobby.votes and lobby.phase == "meeting"


def test_play_again():
    lobby, (imp, a, b, c, d) = started()
    lobby.leave(imp)
    with pytest.raises(GameError, match="host"):
        lobby.play_again(b)
    lobby.play_again(a)
    assert lobby.phase == "lobby" and all(p.alive for p in lobby.players.values())
    lobby.join("New")
    lobby.start(a)
    assert lobby.phase == "play"


def test_chat_rules():
    lobby, (imp, a, b, c, d) = started()
    for p in (imp, a, b, c, d):
        p.inbox = []
    lobby.chat(b, "hello?")  # No talking during play
    a.alive = False
    d.alive = False
    lobby.chat(a, "it was P0")
    assert [len(p.inbox) for p in (imp, a, b, c, d)] == [0, 1, 0, 0, 1]
    lobby._call_meeting("Test")
    lobby.chat(b, "  who\n\x00 did   it  " + "x" * 200)
    assert b.inbox[-1]["text"].startswith("who did it xxx") and len(b.inbox[-1]["text"]) == game.MAX_CHAT


def test_sight_is_mutual_and_walls_block_it():
    for tile in random.Random(1).sample(OPEN, 150):
        assert tile in MAP.sight_from(*tile, 7)
        for other in MAP.sight_from(*tile, 7):
            assert tile in MAP.sight_from(*other, 7)
    assert (23, 25) not in MAP.sight_from(20, 20, 7)  # Bank wall in the way
    assert (23, 25) in MAP.sight_from(23, 20, 7)  # Through the door


def check_no_secrets(lobby, viewer):
    state = lobby.state_for(viewer)
    json.dumps(state)
    if lobby.phase in ("lobby", "over"):
        return
    assert state["summary"] is None
    for r in state["roster"]:
        p = lobby.players[r["id"]]
        assert r["imposter"] == (p.imposter if viewer.imposter and p.imposter else None)
        assert not r["out"] or p.known_dead
    if not viewer.alive:
        return
    vision = lobby.settings["imposterVision" if viewer.imposter else "vision"]
    if lobby.sabotage == "lights" and not viewer.imposter:
        vision = 2
    dark = lobby.sabotage == "lights" and not viewer.imposter
    sight = lobby.map.sight_from(*viewer.tile, vision) | (frozenset() if dark else lobby.map.inside.get(viewer.tile, frozenset()))
    if state["teleblock"] and not viewer.imposter:
        assert {tuple(door) for door in state["teleblock"]["doors"]} <= sight
    if state["you"]["table"] is not None:
        assert any(apart(spot, viewer.tile) <= 1 for spot in lobby.map.tables)
    if lobby.weather.flash and lobby.outside(viewer):
        sight |= lobby.map.outdoors if lobby.settings["roofs"] else lobby.map.everything
    assert all((x, y) in sight for x, y, *_ in state["tracks"])
    assert state["you"]["bounty"] is None or viewer.imposter
    for shown in state["players"]:
        p = lobby.players[shown["id"]]
        assert p is viewer or (p.alive and p.tile in sight and set(shown["steps"]) <= sight)
    assert all((b["x"], b["y"]) in sight for b in state["bodies"])
    if not viewer.imposter:
        assert state["you"]["targets"] == [] and state["you"]["killWait"] == 0
        assert not state["you"]["canSabotage"] and state["you"]["sabotageWait"] == 0
    else:
        assert {t["id"] for t in state["you"]["targets"]} <= {p["id"] for p in state["players"]}
    if viewer.imposter:
        assert state["you"]["station"] is None and state["you"]["task"] is None


@pytest.mark.parametrize("batch", range(4))  # So they can be run side by side
def test_random_games_never_leak_or_get_stuck(batch):
    winners = set()
    phases = set()
    for seed in range(batch * 20, batch * 20 + 20):
        random.seed(seed)
        lobby = Lobby("TEST", MAP)
        for i in range(random.randint(4, 10)):
            lobby.join(f"P{i}")
        host = lobby.players[lobby.host]
        for name, setting in game.SETTINGS.items():
            if seed % 2 and name != "map":  # Half the games use the normal settings
                lobby.change_setting(host, name, random.choice(game.allowed(setting)))
        if len(lobby.players) < lobby.players_needed():
            lobby.change_setting(host, "imposters", 0)
        # Half the games are on each map.
        lobby.change_setting(host, "map", seed // 2 % 2)
        open_tiles = [(x, y) for y in range(MAP.height) for x in range(MAP.width) if lobby.map.is_open(x, y)]
        lobby.start(host)
        for _ in range(4000):
            for p in list(lobby.players.values()):
                roll = random.random()
                if roll < 0.15:
                    lobby.walk(p, random.randint(17, 30), random.randint(13, 28))
                elif roll < 0.2:
                    lobby.follow(p, random.choice(list(lobby.players)))
                elif roll < (0.6 if seed % 4 < 2 else 0.22):
                    lobby.kill(p, random.choice([None, *lobby.players]))
                elif roll < 0.65:
                    lobby.report(p)
                elif roll < 0.66:
                    lobby.ring_bell(p)
                elif roll < 0.67:
                    lobby.open_task(p)
                    lobby.use_trapdoor(p)
                    lobby.go_and_do(p, random.choice(["task", "report", "bell", "repair", "trapdoor"]), *random.choice(open_tiles + [lobby.map.bell]))
                    lobby.start_sabotage(p, random.choice(["lights", "dragon", "teleblock"]), random.choice(list(lobby.map.doors)))
                    lobby.look_at_table(p, random.random() < 0.8)
                    lobby.look_into_orb(p, random.random() < 0.5)
                    lobby.go_and_do(p, "boss", *random.choice(lobby.map.lairs))
                    lobby.attack(p)
                    lobby.repair(p)
                elif roll < 0.70:
                    lobby.click_task(p, random.choice([0, 1, 2, 5, "melee", "net", "pot", "jump", "chop", "heat", "hammer", "feed", None]))
                elif roll < 0.75:
                    # In half the games people kill less and vote well, so skillers get to win too.
                    guilty = [q.id for q in lobby.players.values() if q.imposter and q.alive]
                    lobby.vote(p, random.choice(guilty if seed % 4 >= 2 and guilty else [None, *lobby.players]))
                elif roll < 0.7502:
                    lobby.leave(p)
                elif roll < 0.7506:
                    lobby.drop(p)
                elif roll < 0.76 and p.away is not None:
                    lobby.come_back(p.key)
                elif roll < 0.7602 and len(lobby.players) < 10:
                    lobby.join(f"L{lobby._next_id}")
            lobby.tick()
            phases.add(lobby.phase)
            if lobby.tick_count % 5 == 0:
                for p in lobby.players.values():
                    check_no_secrets(lobby, p)
            if lobby.phase in ("over", "lobby"):
                break
        assert lobby.phase in ("over", "lobby"), f"seed {seed} never ended"
        winners.add(lobby.winner)
    assert {"adventurers", "imposters"} <= winners
    assert {"play", "meeting", "result", "over"} <= phases


def test_following_keeps_up_and_ends_with_a_click():
    lobby = Lobby("TEST", MAP)
    a, b = lobby.join("A"), lobby.join("B")
    put(a, 14, 18)
    put(b, 20, 18)
    lobby.follow(a, b.id)
    lobby.walk(b, 30, 18)
    for _ in range(12):
        lobby.tick()
    assert b.tile == (30, 18) and a.tile == (29, 18)
    lobby.walk(a, 26, 18)
    lobby.walk(b, 33, 18)
    for _ in range(6):
        lobby.tick()
    assert a.tile == (26, 18) and a.following is None
    for bad in (a.id, 99, "2", None, True, [1]):
        lobby.follow(a, bad)
    assert a.following is None


@pytest.mark.parametrize("start", [(14, 18), (19, 18), (20, 18), (20, 19), (21, 17)])
@pytest.mark.parametrize("running", [(True, True), (True, False), (False, False)])
def test_two_people_following_each_other_dance(start, running):
    lobby = Lobby("TEST", MAP)
    a, b = lobby.join("A"), lobby.join("B")
    put(a, *start)
    put(b, 20, 18)
    a.running, b.running = running
    lobby.follow(a, b.id)
    lobby.tick()
    lobby.follow(b, a.id)
    for _ in range(8):
        lobby.tick()  # Time to get to each other
    tiles = set()
    for _ in range(12):
        was = a.tile, b.tile
        lobby.tick()
        # Always moving, on opposite corners, and at the pace of the slower one
        assert len(a.steps) == len(b.steps) == (2 if all(running) else 1)
        assert abs(a.x - b.x) == abs(a.y - b.y) == 1
        if all(running):
            assert (b.tile, a.tile) == was
        tiles |= {*map(tuple, a.steps), *map(tuple, b.steps)}
    assert len(tiles) == 4  # They stay in one place.
    lobby.walk(a, 24, 18)
    for _ in range(10):
        lobby.tick()
    # A click ends it, and the other goes back to plain following.
    assert a.tile == (24, 18) and apart(a.tile, b.tile) == 1 and not a.steps and not b.steps


def test_dancing_stays_on_open_tiles():
    corridor = GameMap({"floor": ["....."] * 3, "objects": ["#####", "     ", "#####"], "spawns": [[0, 1]] * 10})
    lobby = Lobby("TEST", corridor)
    a, b = lobby.join("A"), lobby.join("B")
    (a.x, a.y), (b.x, b.y) = (1, 1), (2, 1)
    lobby.follow(a, b.id)
    lobby.follow(b, a.id)
    for i in range(6):
        lobby.tick()
        assert (a.tile, b.tile) == (((2, 1), (1, 1)) if i % 2 == 0 else ((1, 1), (2, 1)))  # Swapping places
    # Anywhere on the real maps, tight corners included
    for m in [m for m in game.MAPS if not (m.barrows or m.arena)]:
        lobby = Lobby("TEST", m)
        a, b = lobby.join("A"), lobby.join("B")
        random.seed(3)
        tiles = [(x, y) for y in range(m.height) for x in range(m.width) if m.is_open(x, y)]
        for _ in range(150):
            a.x, a.y = random.choice(tiles)
            b.x, b.y = random.choice([t for t in tiles if max(abs(t[0] - a.x), abs(t[1] - a.y)) <= 2])
            lobby.follow(a, b.id)
            lobby.follow(b, a.id)
            for _ in range(6):
                lobby.tick()
                assert all(m.is_open(*tile) for p in (a, b) for tile in p.steps)


def test_following_cannot_track_someone_out_of_sight():
    lobby, (imp, a, b, *_) = started()
    put(a, 14, 18)
    put(b, 36, 27)
    lobby.follow(a, b.id)
    assert a.following is None
    put(b, 16, 18)
    lobby.follow(a, b.id)
    assert a.following == b.id
    put(b, 36, 27)
    lobby.tick()
    assert a.following is None and a.tile == (14, 18)
    b.alive = False
    put(b, 16, 18)
    lobby.follow(a, b.id)  # The living cannot see ghosts
    assert a.following is None


def test_a_meeting_ends_following():
    lobby, (imp, a, b, *_) = started()
    put(a, 14, 18)
    put(b, 16, 18)
    lobby.follow(a, b.id)
    lobby._call_meeting("Test")
    assert a.following is None
    lobby.follow(a, b.id)
    assert a.following is None


def test_only_living_imposters_can_use_trapdoors():
    lobby, (imp, a, *_) = started()
    kitchen, garden = (5, 9), (25, 30)
    for p in (imp, a):
        put(p, 6, 9)
    state = lobby.state_for(a)["you"]
    assert (state["trapdoor"], state["trapdoorWait"]) == (None, 0)
    lobby.use_trapdoor(a)
    assert a.tile == (6, 9)
    assert lobby.state_for(imp)["you"]["trapdoor"] == "Herb garden"
    lobby.walk(imp, 10, 9)
    lobby.use_trapdoor(imp)
    lobby.tick()
    assert imp.tile == garden and imp.steps == []
    lobby.use_trapdoor(imp)  # Too soon
    assert imp.tile == garden
    for _ in range(game.TRAPDOOR_WAIT):
        lobby.tick()
    lobby.use_trapdoor(imp)
    assert imp.tile == kitchen
    imp.trapdoor_wait = 0
    imp.alive = False
    lobby.use_trapdoor(imp)
    assert imp.tile == kitchen


def test_every_trapdoor_leads_to_a_named_room_and_back():
    assert len(MAP.trapdoors) == 12
    for door, way_out in MAP.trapdoors.items():
        assert MAP.trapdoors[way_out] == door
        assert MAP.is_open(*door) and MAP.room_at(*door)


def test_nobody_can_follow_through_a_trapdoor():
    lobby, (imp, a, *_) = started()
    put(imp, 6, 9)
    put(a, 9, 9)
    lobby.follow(a, imp.id)
    assert a.following == imp.id
    lobby.use_trapdoor(imp)
    lobby.tick()
    assert a.following is None


BRAZIERS = [(12, 31), (15, 31)]
BALLISTAE = [(13, 14), (34, 14)]


def sabotaged(kind):
    lobby, players = started()
    lobby.sabotage_wait = 0
    lobby.start_sabotage(players[0], kind)
    assert lobby.sabotage == kind
    return lobby, players


def test_only_living_imposters_can_sabotage_and_not_too_often():
    lobby, (imp, a, *_) = started()
    lobby.start_sabotage(imp, "lights")
    assert lobby.sabotage is None  # Too soon
    lobby.sabotage_wait = 0
    for player, kind in [(a, "lights"), (imp, "nonsense"), (imp, None), (imp, ["lights"])]:
        lobby.start_sabotage(player, kind)
        assert lobby.sabotage is None
    lobby.start_sabotage(imp, "lights")
    lobby.start_sabotage(imp, "dragon")
    assert lobby.sabotage == "lights"  # One at a time


def test_lights_out_dims_only_skillers_until_both_braziers_burn():
    lobby, (imp, a, b, *_) = sabotaged("lights")
    assert (lobby.vision(imp), lobby.vision(a)) == (7, 2)
    assert len(lobby.state_for(a)["sight"]) == 5
    lobby.repair(a)  # Too far away
    assert not lobby.repaired
    put(a, *BRAZIERS[0])
    lobby.repair(a)
    lobby.repair(a)
    assert lobby.vision(a) == 2 and len(lobby.state_for(a)["sabotage"]["left"]) == 1
    put(a, *BRAZIERS[1])
    lobby.repair(a)
    assert lobby.sabotage is None and lobby.vision(a) == 7
    assert lobby.sabotage_wait == game.SABOTAGE_WAIT


def test_the_dragon_needs_two_different_people():
    lobby, (imp, a, b, *_) = sabotaged("dragon")
    put(a, *BALLISTAE[0])
    lobby.repair(a)
    put(a, *BALLISTAE[1])
    lobby.repair(a)
    assert lobby.sabotage == "dragon" and lobby.state_for(a)["sabotage"]["helped"]
    put(b, *BALLISTAE[1])
    b.alive = False
    lobby.repair(b)  # Ghosts cannot help
    assert lobby.sabotage == "dragon"
    b.alive = True
    lobby.repair(b)
    assert lobby.sabotage is None and lobby.phase == "play"


def test_imposters_win_if_the_dragon_is_ignored():
    lobby, (imp, *_) = sabotaged("dragon")
    for _ in range(game.SABOTAGES["dragon"]["time"] - 1):
        lobby.tick()
    assert lobby.phase == "play"
    lobby.tick()
    assert (lobby.phase, lobby.winner) == ("over", "imposters")
    assert lobby.state_for(imp)["sabotage"] is None


def test_no_bell_during_a_sabotage_but_a_report_ends_it():
    lobby, (imp, a, b, *_) = sabotaged("dragon")
    put(a, 25, 26)
    assert lobby.at_bell(a)
    lobby.ring_bell(a)
    assert lobby.phase == "play"
    put(b, 24, 26)
    lobby.bodies.append(game.Body(99, "Zed", 24, 26))
    lobby.report(b)
    assert lobby.phase == "meeting" and lobby.sabotage is None


def test_two_people_can_reach_the_ballistae_in_time_even_walking():
    for spot in BALLISTAE:
        assert set(OPEN) <= set(MAP.within_steps(spot, game.SABOTAGES["dragon"]["time"] - 1))


def test_a_tower_has_one_way_in_and_a_view_over_its_walls():
    for x in (13, 34):
        assert MAP.find_path((x, 17), (x, 14)) == [(x, 16), (x, 15), (x, 14)]
        for side in (x - 2, x + 2):
            assert not MAP.is_open(side, 14)
        assert (x - 3, 14) in MAP.sight_from(x, 14, 5) and (x - 2, 17) in MAP.sight_from(x, 14, 5)


def test_anyone_can_use_trapdoors_in_the_lobby_but_not_once_it_starts():
    lobby = Lobby("TEST", MAP)
    players = [lobby.join(f"P{i}") for i in range(5)]
    for p in players:
        put(p, 6, 9)
        assert lobby.state_for(p)["you"]["trapdoor"] == "Herb garden"
        lobby.use_trapdoor(p)
        assert p.tile == (25, 30)
        lobby.use_trapdoor(p)
        assert p.tile == (25, 30)  # Too soon
    for _ in range(game.TRAPDOOR_WAIT):
        lobby.tick()
    lobby.use_trapdoor(players[0])
    assert players[0].tile == (5, 9)
    lobby.start(players[0])
    for p in players:
        put(p, 6, 9)
        assert p.trapdoor_wait == 0
        assert (lobby.state_for(p)["you"]["trapdoor"] is not None) == p.imposter


def test_spawns_are_side_by_side_and_shuffled_whatever_the_role():
    for count in range(4, 11):
        spots = MAP.spawns[:count]
        for spot in spots:
            assert any(game.apart(spot, other) == 1 for other in spots if other != spot)
    seen = {True: set(), False: set()}
    for seed in range(200):
        random.seed(seed)
        lobby = Lobby("TEST", MAP)
        players = [lobby.join(f"P{i}") for i in range(4)]
        lobby.start(players[0])
        assert {p.tile for p in players} == set(MAP.spawns[:4])
        for p in players:
            seen[p.imposter].add((p.name, p.tile))
    assert len(seen[True]) == len(seen[False]) == 16  # Everyone, everywhere, in either role
    again = {p.name: p.tile for p in players}
    lobby._resume()
    assert sorted(again.values()) == sorted(p.tile for p in players)
    late = lobby.players.pop(players[0].id)
    lobby.phase = "lobby"
    assert lobby.join("New").seat == late.seat


def ticks_on(lobby, count=60):
    for _ in range(count):
        lobby.tick()


def test_every_place_can_be_clicked_from_the_bank():
    things = [("task", spot) for spots in MAP.stations.values() for spot in spots]
    things += [("trapdoor", spot) for spot in MAP.trapdoors] + [("bell", MAP.bell)]
    for action, spot in things:
        end = MAP.path_beside(MAP.spawns[0], spot)[-1]
        assert apart(end, spot) <= 1 and spot in MAP.sight_from(*end, 7), (action, spot)


def test_clicking_a_task_walks_there_and_starts_it():
    lobby, (imp, a, *_) = started()
    for kind, spots in MAP.stations.items():
        lobby.phase = "lobby"
        lobby.go_and_do(a, "task", *spots[-1])
        assert a.task is None  # Not before they get there
        for _ in range(100):  # The length of the map, once out of energy
            if a.task is None:
                lobby.tick()
        assert a.task.view()["kind"] == kind and a.errand is None
    lobby.phase = "play"
    lobby.go_and_do(imp, "task", *MAP.stations["prayer"][0])
    ticks_on(lobby)
    assert imp.task is None and apart(imp.tile, MAP.stations["prayer"][0]) == 1


def test_walking_off_forgets_what_was_clicked():
    lobby, (imp, a, b, *_) = started()
    lobby.go_and_do(a, "bell", *MAP.bell)
    lobby.tick()
    lobby.walk(a, *a.tile)
    lobby.go_and_do(b, "bell", *MAP.bell)
    lobby.follow(b, a.id)
    ticks_on(lobby)
    assert lobby.phase == "play" and not a.bell_used and not b.bell_used
    lobby.go_and_do(a, "bell", *MAP.bell)
    ticks_on(lobby, 15)
    assert lobby.phase == "meeting" and a.bell_used and a.errand is None
    lobby.go_and_do(a, "bell", *MAP.bell)
    assert a.errand is None


def test_clicking_a_body_reports_it_and_an_empty_tile_does_nothing():
    lobby, (imp, a, b, c, d) = started()
    spread([imp, a, b, c, d])
    lobby.bodies.append(game.Body(d.id, d.name, 24, 28))
    d.alive = False
    lobby.go_and_do(b, "report", 40, 8)  # Nobody there
    lobby.go_and_do(imp, "report", 24, 28)
    ticks_on(lobby, 8)
    assert lobby.phase == "meeting" and "P0 found the body of P4" in lobby.meeting


def test_only_pkers_can_click_trapdoors_in_a_game():
    lobby, (imp, a, *_) = started()
    door, way_out = next(iter(MAP.trapdoors.items()))
    for p in (imp, a):
        lobby.go_and_do(p, "trapdoor", *door)
    ticks_on(lobby)
    assert imp.tile == way_out and apart(a.tile, door) <= 1


def test_bad_clicks_are_ignored():
    lobby, (imp, a, *_) = started()
    for bad in [("kill", 5, 5), (None, 5, 5), ([], 5, 5), ("task", "5", 5), ("task", -1, 5), ("task", 5, 999), ("task", True, 5)]:
        lobby.go_and_do(a, *bad)
        assert a.errand is None


def test_the_summary_counts_and_waits_for_the_end():
    lobby, (imp, a, b, c, d) = started()
    spread([imp, a, b, c, d])
    lobby.walk(a, 6, 10)
    ticks_on(lobby, 5)
    walked, idle = a.stats["tiles"], a.stats["wasted"]
    assert walked == 3 and idle == 3  # Two tiles, one tile, then nothing
    assert imp.stats["wasted"] == 5 and lobby.play_ticks == 5
    put(imp, 6, 8)
    put(d, 6, 9)
    put(a, 40, 28)
    lobby.kill(imp)
    lobby.tick()
    assert d.stats["wasted"] == 5  # Not after they die
    lobby.report(imp)
    lobby._open_vote()
    for voter, target in [(imp, a), (a, imp), (b, imp), (c, None)]:
        assert lobby.state_for(voter)["summary"] is None
        lobby.vote(voter, target and target.id)
    ticks_on(lobby, 30)
    assert lobby.phase == "over"
    summary = lobby.state_for(d)["summary"]
    rows = {row["id"]: row for row in summary["players"]}
    assert summary["seconds"] == 4 and len(rows) == 5
    assert (rows[imp.id]["kills"], rows[imp.id]["reports"], rows[imp.id]["votes"], rows[imp.id]["rightVotes"]) == (1, 1, 1, 0)
    assert (rows[a.id]["votes"], rows[a.id]["rightVotes"]) == (1, 1) and rows[c.id]["votes"] == 0
    lobby.play_again(imp)
    assert lobby.state_for(a)["summary"] is None


def test_a_visitor_on_the_way_to_a_task_does_not_stop_the_clock():
    lobbies = game.Lobbies(game.MAPS[0])
    lobby = lobbies.create()
    players = [lobby.join(name) for name in "ABCDE"]
    lobby.start(players[0])
    player = next(p for p in players if not p.imposter)
    lobby.go_and_do(player, "task", *lobby.map.stations[lobby.next_part(player, player.tasks[0])][0])
    player.visitor = game.EVENTS[0]()
    player.visitor.left = 10**6
    for _ in range(150):
        lobbies.tick()
    assert player.task is None
    assert any(line["text"] == "Deal with your visitor first." for line in player.inbox)


def test_one_broken_lobby_does_not_stop_the_others(monkeypatch):
    lobbies = game.Lobbies(game.MAPS[0])
    broken, fine = lobbies.create(), lobbies.create()
    monkeypatch.setattr(broken, "tick", lambda: 1 / 0)
    lobbies.tick()
    assert fine.tick_count == 1


def beside_pool(lobby, player, which=0):
    player.x, player.y = lobby.map.path_beside(player.tile, lobby.map.pools[which])[-1]


def test_an_energy_pool_works_once_for_each_task():
    lobby, (imp, a, b, *_) = started()
    beside_pool(lobby, a)
    a.energy = 3
    assert lobby.state_for(a)["you"]["atPool"] and not lobby.state_for(a)["you"]["poolReady"]
    with pytest.raises(GameError, match="Finish a task"):
        lobby.use_pool(a)
    a.task = SimpleNamespace(finished=True, view=lambda: {"kind": TASKS[a.tasks[0]][0]})
    lobby._finish_task_if_done(a)
    assert lobby.state_for(a)["you"]["poolReady"] and not lobby.state_for(b)["you"]["poolReady"]
    lobby.use_pool(b)  # Nowhere near one
    # Running out made them walk, so they run again.
    a.running, a.tired = False, True
    lobby.use_pool(a)
    assert a.energy == game.MAX_ENERGY and a.running
    a.energy = 3
    with pytest.raises(GameError, match="Finish a task"):
        lobby.use_pool(a)
    # It is not wasted on someone who needs nothing.
    a.thirsty, a.energy = True, game.MAX_ENERGY
    with pytest.raises(GameError, match="already"):
        lobby.use_pool(a)
    assert a.thirsty


def test_pkers_can_use_the_pools_too_and_nobody_is_told():
    lobby, (imp, a, *_) = started()
    beside_pool(lobby, imp, 1)
    imp.energy = 3
    with pytest.raises(GameError, match="empty for another"):
        lobby.use_pool(imp)
    for _ in range(game.POOL_WAIT):
        lobby.tick()
    beside_pool(lobby, a, 1)
    imp.energy = 3
    lobby.use_pool(imp)
    assert imp.energy == game.MAX_ENERGY and imp.pool_wait == game.POOL_WAIT
    assert lobby.state_for(a)["you"]["poolWait"] == 0 and "pool" not in json.dumps(lobby.state_for(a)["players"])


def test_all_three_energy_pools_in_one_game_unlock_the_drink_emote():
    lobby, (imp, a, *_) = started()

    def drink(player, which):
        put(player, *lobby.map.spawns[0])
        beside_pool(lobby, player, which)
        player.energy, player.thirsty, player.pool_wait = 3, True, 0
        lobby.use_pool(player)

    lobby.do_emote(a, "energy")
    assert a.emote is None
    for which in (0, 1, 1, 0):
        drink(a, which)
    assert not game.progress.may_emote(a.skills, "energy")
    drink(imp, 2)  # Someone else's don't help.
    lobby.do_emote(a, "energy")
    assert a.emote is None
    drink(a, 2)
    assert game.progress.may_emote(a.skills, "energy") and not game.progress.may_emote(imp.skills, "energy")
    assert sum("White Monster emote" in line["text"] for line in a.inbox) == 1
    assert not any("White Monster" in line["text"] for line in imp.inbox)
    lobby.do_emote(a, "energy")
    assert a.emote == "energy"
    # They start again with each game, and it only counts once in each.
    drink(a, 2)
    assert game.progress.count_of(a.skills, "allPools") == 1
    lobby._finish("adventurers", "x")
    lobby.phase = "lobby"
    lobby.start(lobby.players[lobby.host])
    assert all(not p.pools_used for p in lobby.players.values())


def test_walking_up_to_a_pool_uses_it():
    lobby = Lobby("TEST", MAP)
    a = lobby.join("A")
    for x, y in MAP.pools:
        a.energy = 20
        lobby.go_and_do(a, "pool", x, y)
        for _ in range(60):
            lobby.tick()
            if a.energy > 90:
                break
        assert a.energy > 90 and apart(a.tile, (x, y)) == 1


def test_everyone_has_full_energy_after_a_meeting():
    lobby, players = started()
    players[1].energy, players[1].running, players[1].tired = 0, False, True
    players[2].energy, players[2].running = 10, False  # Walking because they want to
    lobby._call_meeting("Test")
    for _ in range(1000):
        lobby.tick()
        if lobby.phase == "play":
            break
    assert lobby.phase == "play" and all(p.energy == game.MAX_ENERGY for p in players)
    assert players[1].running and not players[2].running


def test_ghosts_never_tire():
    lobby, (imp, a, *_) = started()
    a.energy, a.running, a.tired = 0, False, True
    a.alive = False
    lobby.tick()
    for x in (6, 40, 6):
        lobby.walk(a, x, 18)
        for _ in range(15):
            lobby.tick()
            assert a.energy == game.MAX_ENERGY and a.running and (len(a.steps) == 2 or a.tile == (x, 18))
    lobby.set_running(a, False)  # They can still choose to walk.
    lobby.walk(a, 40, 18)
    lobby.tick()
    assert len(a.steps) == 1 and not a.running
    beside_pool(lobby, a)
    assert not lobby.state_for(a)["you"]["atPool"] and not lobby.state_for(a)["you"]["poolReady"]


def test_a_meeting_leaves_everyone_where_they_were_until_it_is_over():
    lobby, (imp, a, *_) = started()
    put(a, 14, 18)
    lobby.walk(a, 30, 18)
    lobby.tick()
    was = a.tile
    lobby._call_meeting("Test")
    lobby.walk(a, 20, 18)
    for _ in range(20):
        lobby.tick()
        me = next(p for p in lobby.state_for(a)["players"] if p["id"] == a.id)
        assert lobby.phase == "meeting" and (me["x"], me["y"]) == was


def test_the_magic_ball_shows_who_is_alive():
    lobby, (imp, a, b, c, d) = started()
    here = lobby.map.path_beside(MAP.spawns[0], MAP.orbs[0])[-1]
    put(a, *here)
    for p, x in ((imp, 6), (b, 7), (c, 8), (d, 9)):
        put(p, x, 9)
    lobby.look_into_orb(b, True)  # Nowhere near it
    assert lobby.state_for(b)["you"]["vitals"] is None and not lobby.state_for(b)["you"]["canOrb"]
    assert lobby.state_for(a)["you"]["canOrb"] and lobby.state_for(a)["you"]["vitals"] is None
    lobby.look_into_orb(a, True)
    assert [v["alive"] for v in lobby.state_for(a)["you"]["vitals"]] == [True] * 5
    lobby.kill(imp)
    dead = [p for p in (b, c, d) if not p.alive]
    assert len(dead) == 1
    seen = lobby.state_for(a)["you"]["vitals"]
    # Who, but nothing about where, or who did it
    assert [v for v in seen if not v["alive"]] == [{"id": dead[0].id, "alive": False, "known": False}]
    # Nobody else is told, and neither is the rest of the page.
    assert lobby.state_for(imp)["you"]["vitals"] is None
    assert not any(r["out"] or r["imposter"] for r in lobby.state_for(a)["roster"])
    lobby.walk(a, 24, 18)
    assert lobby.state_for(a)["you"]["vitals"] is None  # Walking off ends it.
    put(a, *here)
    lobby.look_into_orb(a, True)
    lobby._call_meeting("Test")
    assert lobby.state_for(a)["you"]["vitals"] is None
    lobby._resume()
    put(dead[0], *here)
    lobby.look_into_orb(dead[0], True)  # Ghosts can use it too.
    assert [v["id"] for v in lobby.state_for(dead[0])["you"]["vitals"] if not v["alive"]] == [dead[0].id]


def test_a_pker_chooses_who_to_kill_in_a_stack():
    lobby, (imp, a, b, c, d) = started()
    put(d, 6, 9)
    for p in (imp, a, b, c):
        put(p, 24, 25)
    assert [t["name"] for t in lobby.state_for(imp)["you"]["targets"]] == ["P1", "P2", "P3"]
    assert lobby.state_for(a)["you"]["targets"] == []
    for bad in (d.id, imp.id, 99):  # Out of reach, themselves and nobody
        lobby.kill(imp, bad)
    assert not lobby.bodies and imp.kill_wait == 0
    lobby.kill(imp, b.id)
    assert [x.id for x in lobby.bodies] == [b.id] and a.alive and c.alive and imp.kill_wait > 0
    # Without choosing, it is the nearest.
    imp.kill_wait = 0
    put(a, 25, 25)
    lobby.kill(imp)
    assert not c.alive and a.alive


@pytest.mark.parametrize("skillers", [0, 1])
@pytest.mark.parametrize("pkers", [0, 1])
def test_either_side_can_be_given_infinite_run_energy(pkers, skillers):
    lobby, (imp, a, *_) = started()
    lobby.settings.update(imposterEnergy=pkers, energy=skillers)
    for p, infinite in ((imp, pkers), (a, skillers)):
        p.energy, p.running, p.tired = 0, False, True
        put(p, 24, 18)
        lobby.walk(p, 40, 18)
        for _ in range(4):
            lobby.tick()
        assert (p.energy == game.MAX_ENERGY and p.running) == bool(infinite)
        if infinite:
            lobby.set_running(p, False)  # They can still choose to walk.
            lobby.tick()
            assert not p.running


def icy(monkeypatch, roll=0.99):
    """A PKer with ice barrage ready, 4 tiles from one skiller. The rest are elsewhere."""
    monkeypatch.setattr(game.random, "random", lambda: roll)
    lobby, (imp, a, *rest) = started()
    for p in rest:
        put(p, 6, 9)
    put(imp, 22, 18)
    put(a, 26, 18)
    imp.freeze_wait = 0
    return lobby, imp, a, rest


def test_ice_barrage_holds_someone_in_place(monkeypatch):
    lobby, imp, a, _ = icy(monkeypatch)
    imp.kill_wait = 7
    lobby.walk(a, 30, 18)
    lobby.freeze(imp)
    assert imp.freeze_used and imp.kill_wait == 7  # It has nothing to do with killing.
    assert a.frozen == game.ticks(9) == 15
    lobby.walk(a, 28, 18)
    for _ in range(15):
        lobby.tick()
        assert a.tile == (26, 18)
    assert "stops you from moving" in a.inbox[-1]["text"]
    lobby.walk(a, 28, 18)
    lobby.tick()
    assert not a.frozen and a.tile == (28, 18)


def test_you_can_freeze_and_then_kill(monkeypatch):
    lobby, imp, a, _ = icy(monkeypatch)
    put(imp, 25, 18)
    lobby.freeze(imp)
    lobby.kill(imp)
    assert not a.alive and not a.frozen


def test_ice_barrage_can_splash_and_is_used_up(monkeypatch):
    for roll, held in ((0.19, False), (0.2, True)):
        lobby, imp, a, _ = icy(monkeypatch, roll)
        lobby.freeze(imp)
        assert (a.frozen > 0) == held and imp.freeze_used
        assert lobby.state_for(a)["casts"][0]["splash"] is not held
        a.frozen = 0
        monkeypatch.setattr(game.random, "random", lambda: 0.99)
        lobby.freeze(imp)
        assert not a.frozen
        # Another for the next round, after its own cooldown
        lobby._call_meeting("Test")
        lobby._resume()
        assert not imp.freeze_used and imp.freeze_wait == game.ticks(15)
        put(imp, 22, 18)
        put(a, 26, 18)
        lobby.freeze(imp)
        assert not a.frozen and not imp.freeze_used


def test_a_meeting_thaws_everyone(monkeypatch):
    lobby, imp, a, _ = icy(monkeypatch)
    lobby.freeze(imp)
    lobby._call_meeting("Test")
    lobby._resume()
    assert not a.frozen


def test_who_ice_barrage_can_be_cast_on(monkeypatch):
    lobby, imp, a, rest = icy(monkeypatch)
    lobby.settings["freezeReach"] = 3
    lobby.freeze(imp)
    assert not imp.freeze_used  # Too far
    lobby.settings["freezeReach"] = 10
    lobby.freeze(imp, rest[0].id)
    lobby.freeze(a, imp.id)
    assert not imp.freeze_used and not a.freeze_used  # Out of sight, and not a PKer
    lobby.settings["freezeTime"] = 0
    assert lobby.state_for(imp)["you"]["barrage"] is None
    lobby.freeze(imp)
    assert not imp.freeze_used
    lobby.settings["freezeTime"] = 9
    a.imposter = True
    lobby.freeze(imp)
    assert not imp.freeze_used  # Not on each other
    a.imposter, imp.alive = False, False
    lobby.freeze(imp)
    assert not imp.freeze_used


def test_only_those_who_can_see_it_learn_of_an_ice_barrage(monkeypatch):
    lobby, imp, a, (b, c, d) = icy(monkeypatch)
    put(b, 24, 20)
    lobby.freeze(imp, a.id)
    for p in (a, b):
        state = lobby.state_for(p)
        assert len(state["casts"]) == 1 and set(state["casts"][0]) == {"id", "x", "y", "splash"}
        assert next(q for q in state["players"] if q["id"] == a.id)["frozen"]
        assert next(q for q in state["players"] if q["id"] == imp.id)["emote"]["kind"] == "barrage"
        assert state["you"]["barrage"] is None
    far = lobby.state_for(c)
    assert far["casts"] == [] and "barrage" not in json.dumps([far["players"], c.inbox]) and "rozen" not in json.dumps(c.inbox)
    assert lobby.state_for(imp)["you"]["barrage"]["used"]
    lobby.do_emote(b, "barrage")  # It would frame whoever did it.
    assert b.emote is None
    for _ in range(game.CAST_LENGTH):
        lobby.tick()
    assert lobby.state_for(a)["casts"] == [] and imp.emote is None


def test_the_frozen_can_still_use_what_is_in_reach(monkeypatch):
    lobby, imp, a, _ = icy(monkeypatch)
    lobby.freeze(imp)
    lobby.bodies.append(game.Body(99, "Gone", 27, 18))
    lobby.go_and_do(a, "report", 27, 18)
    lobby.tick()
    lobby.report(a)
    assert lobby.phase == "meeting"


def test_ice_barrage_in_the_lobby_is_only_for_show(monkeypatch):
    monkeypatch.setattr(game.random, "random", lambda: 0.99)
    lobby = Lobby("TEST", MAP)
    a, b, c = (lobby.join(f"P{i}") for i in range(3))
    put(a, 22, 18)
    put(b, 24, 18)
    put(c, 6, 9)
    lobby.freeze(a)
    assert not lobby.casts and lobby.state_for(a)["you"]["barrage"] is None  # Not without the staff
    for p in (a, b):
        p.gear = {"weapon": "staff", "shield": None, "cape": 0}
    looks = lambda: {p["id"]: p["frozen"] for p in lobby.state_for(c)["players"]}
    assert [t["id"] for t in lobby.state_for(a)["you"]["barrage"]["targets"]] == [b.id]
    lobby.freeze(a)
    assert looks() == {a.id: False, b.id: True, c.id: False} and lobby.state_for(c)["casts"]
    assert a.emote == "barrage" and not b.frozen and not a.freeze_used
    lobby.freeze(a)
    assert len(lobby.casts) == 1  # Only as often as the last one takes
    lobby.walk(b, 28, 18)  # Nothing holds them.
    lobby.tick()
    assert b.tile == (26, 18) and not any(looks().values())
    for _ in range(game.CAST_LENGTH):
        lobby.tick()
    put(b, 24, 18)
    lobby.freeze(b)  # As many times as they like
    lobby.freeze(a)
    assert a.iced and b.iced
    for _ in range(game.CAST_LENGTH):
        lobby.tick()
    assert not any(looks().values())
    lobby.settings["freezeTime"] = 0
    lobby.freeze(a)
    assert not b.iced and lobby.state_for(a)["you"]["barrage"] is None
    # None of it carries over into the game.
    lobby.settings["freezeTime"] = 9
    lobby.freeze(a)
    lobby.join("P3")
    lobby.start(a)
    assert not b.iced and not lobby.casts and a.freeze_wait == game.ticks(15) and not a.freeze_used


def test_the_magic_ball_tells_old_deaths_from_new():
    lobby, (imp, a, b, c, d) = started(imposters=(0,))
    lobby.settings["roofs"] = 1
    for p in (b, c, d):
        put(p, 6, 9)
    put(imp, 24, 25)
    put(b, 25, 25)
    deaths = lambda: {v["id"]: v["known"] for v in lobby.vitals() if not v["alive"]}
    lobby.kill(imp)
    assert deaths() == {b.id: False}
    lobby._call_meeting("Test")
    lobby._open_vote()
    for p in (imp, a, c, d):
        lobby.vote(p, None)
    while lobby.phase != "play":
        lobby.tick()
    assert deaths() == {b.id: True}
    c.alive = False  # Another, this round
    assert deaths() == {b.id: True, c.id: False}


def test_the_magic_ball_knows_who_was_voted_out():
    lobby, (imp, a, b, c, d, e, f) = started(7)
    lobby._call_meeting("Test")
    lobby._open_vote()
    for p in (imp, a, b, c, d, e, f):
        lobby.vote(p, f.id)
    while lobby.phase != "play":
        lobby.tick()
    assert [v["known"] for v in lobby.vitals() if not v["alive"]] == [True]


def with_dragon(count=5, imposters=(0,), at=(41, 37), kind="kbd"):
    lobby, players = started(count, imposters)
    lobby.boss_kind = kind
    lobby.map = GameMap({**MAP.data, "lairs": [at]})
    for p, tile in zip(players, [(24, 25), (6, 7), (8, 27), (20, 7), (12, 18), (24, 18), (24, 28)]):
        put(p, *tile)
    lobby.play_ticks = game.ticks(lobby.settings["boss"])
    lobby.tick()
    lobby.tick()
    assert lobby.boss.tile == at
    lobby.boss.rest = 9999  # No breath unless a test wants it
    return lobby, players


@pytest.mark.parametrize("game_map", [m for m in game.MAPS if not (m.barrows or m.arena)])
def test_the_dragon_lands_where_everyone_can_get_round_it(game_map):
    everywhere = set(game_map._anywhere())
    used = {s for spots in game_map.stations.values() for s in spots} | set(game_map.pools) | {game_map.bell}
    used |= {s for spots in game_map.repairs.values() for s in spots}
    assert len(game_map.lairs) >= 4
    for x, y in game_map.lairs:
        lair = {(x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)}
        assert lair <= everywhere and not lair & set(game_map.trapdoors)
        assert not any((x, y) in inside for inside in game_map.inside.values())
        left = set(game_map.within_steps(game_map.spawns[0], 999, lair))
        assert left == everywhere - lair
        assert all(any(apart(s, t) <= 1 for t in left) for s in used)


def test_the_dragon_comes_once_and_everyone_hears_where():
    lobby, players = with_dragon()
    for p in players:
        boss = lobby.state_for(p)["boss"]
        assert (boss["x"], boss["y"], boss["place"], boss["health"]) == (41, 37, "Market", 100)
        assert any("landed near the Market" in line["text"] for line in p.inbox)
    for _ in range(120):
        lobby.tick()
    assert lobby.boss is None and not lobby.boss_slain and lobby.boss_came


def test_the_dragon_can_be_turned_off():
    lobby, _ = started()
    lobby.settings["boss"] = 0
    lobby.play_ticks = 5000
    for _ in range(5):
        lobby.tick()
    assert lobby.boss is None


def test_the_dragon_is_walked_round_not_through():
    lobby, (_, a, *_) = with_dragon()
    put(a, 38, 37)
    lobby.walk(a, 44, 37)
    for _ in range(12):
        lobby.tick()
        assert a.tile not in lobby.boss.tiles
    assert a.tile == (44, 37)
    lobby.walk(a, 41, 37)  # Onto it
    for _ in range(6):
        lobby.tick()
    assert lobby.boss.apart(a.tile) == 1


def test_whoever_is_under_the_dragon_is_moved_out_of_its_way():
    lobby, (_, a, *_) = started()
    lobby.map = GameMap({**MAP.data, "lairs": [(41, 37)]})
    put(a, 41, 37)
    lobby.play_ticks = 9999
    lobby.tick()
    assert lobby.boss and a.tile not in lobby.boss.tiles and MAP.is_open(*a.tile)


def test_the_dragon_never_lands_on_a_body():
    lobby, _ = started()
    lobby.map = GameMap({**MAP.data, "lairs": [(41, 37)]})
    lobby.bodies.append(game.Body(99, "X", 43, 38))
    lobby.play_ticks = 9999
    lobby.tick()
    assert lobby.boss is None
    lobby.bodies.clear()
    lobby.tick()
    assert lobby.boss


def test_walking_up_to_fight_and_killing_it_moves_the_bar():
    lobby, (imp, a, b, *_) = with_dragon()
    put(a, 34, 36)
    put(b, 38, 38)
    done, total = lobby.task_progress()
    lobby.go_and_do(a, "boss", 41, 37)
    lobby.attack(b)
    for _ in range(12):
        lobby.tick()
    assert a.fighting and b.fighting and lobby.boss.apart(a.tile) == 2
    lobby.boss.health = 1
    for _ in range(40):
        lobby.tick()
    assert lobby.boss_slain and lobby.boss is None and not a.fighting
    assert lobby.task_progress() == (done + 4, total)  # One for each skiller, whoever fought
    assert a.parts_done.total() == 0


def test_killing_the_dragon_can_win_the_game():
    lobby, (imp, a, *_) = with_dragon()
    for p in lobby.players.values():
        if not p.imposter:
            p.parts_done = game.Counter({task: len(TASKS[task]) for task in p.tasks})
    a.parts_done.subtract([a.tasks[0]])
    put(a, 38, 37)
    lobby.boss.health = 1
    lobby.attack(a)
    for _ in range(40):
        lobby.tick()
    assert lobby.winner == "adventurers" and lobby.task_progress()[0] == lobby.task_progress()[1]


def test_pkers_hit_the_dragon_like_anyone_and_only_the_living_can():
    lobby, (imp, a, ghost, *_) = with_dragon()
    ghost.alive = False
    for p in (imp, ghost):
        put(p, 38, 37)
        lobby.attack(p)
    for _ in range(60):
        lobby.tick()
    assert imp.stats["boss"] > 0 and ghost.stats["boss"] == 0


@pytest.mark.parametrize("kind", ["fire", "ice", "shock"])
def test_breath_can_be_dodged_and_never_kills(kind):
    lobby, (_, a, b, *_) = with_dragon()
    put(a, 38, 37)
    put(b, 38, 38)
    for p in (a, b):
        lobby.attack(p)
        p.energy = 80
    lobby.boss.breath = {"kind": kind, "x": 38, "y": 38, "ticks": 3}
    lobby.walk(a, 39, 34)
    before = b.stats["boss"]
    for _ in range(3):
        lobby.tick()
    assert a.alive and b.alive and a.fighting  # Stepping aside does not end the fight
    assert not any("dragon's" in line["text"] for line in a.inbox)
    assert any("dragon's" in line["text"] for line in b.inbox)
    if kind == "fire":
        assert b.energy < 45 < a.energy
    elif kind == "ice":
        assert b.frozen and not a.frozen
    else:
        assert b.swing_wait > 4 >= a.swing_wait


def test_a_meeting_only_makes_the_dragon_wait():
    lobby, (_, a, *_) = with_dragon()
    lobby.boss.health = 50
    left = lobby.boss.left
    lobby._call_meeting("Test")
    for _ in range(20):
        lobby.tick()
    assert lobby.boss.left == left
    lobby._resume()
    lobby.tick()
    assert lobby.boss.health == 50 and lobby.boss.left == left - 1


def test_the_fight_is_only_seen_from_near_it():
    lobby, (_, a, far, *_) = with_dragon()
    put(a, 38, 37)
    lobby.attack(a)
    lobby.boss.breath = {"kind": "ice", "x": 43, "y": 39, "ticks": 3}
    lobby.tick()
    assert lobby.state_for(a)["boss"]["breath"]
    hidden = lobby.state_for(far)["boss"]
    assert hidden["breath"] is None and hidden["hits"] == []
    assert a.id not in {p["id"] for p in lobby.state_for(far)["players"]}


def test_the_dragons_health_never_says_who_is_dead():
    lobby, (_, a, b, *_) = started()
    lobby.map = GameMap({**MAP.data, "lairs": [(41, 37)]})
    b.alive = False  # Not found yet
    lobby.play_ticks = 9999
    lobby.tick()
    other, _ = with_dragon()
    assert lobby.boss.full == other.boss.full


def test_claw_specs_are_only_for_fun_in_the_lobby():
    lobby = Lobby("TEST", MAP)
    a, b, c, _ = (lobby.join(f"P{i}") for i in range(4))
    put(a, 18, 18)
    put(b, 24, 18)
    put(c, 6, 9)
    look = lambda: {p["id"]: p["emote"] and p["emote"]["kind"] for p in lobby.state_for(c)["players"]}
    lobby.spec(a, b.id)
    assert a.following is None  # Not without the claws
    a.gear = {"weapon": "claws", "shield": None, "cape": 0}
    for bad in (None, a.id, 99, "2", []):
        lobby.spec(a, bad)
        assert a.specing is None
    lobby.spec(a, b.id)
    lobby.follow(b, a.id)  # Which would otherwise start a dance
    b.following = None
    for _ in range(10):
        lobby.tick()
        if lobby.specs:
            break
        assert not a.emote
    state = lobby.state_for(c)
    (spec,) = state["specs"]
    assert spec["target"] == b.id and len(spec["hits"]) == 4 and look()[a.id] == "claws"
    assert game.apart(a.tile, b.tile) == 1 and a.facing == (1, 0) and not a.steps and b.tile == (24, 18) and b.alive
    # Once only, and not again until they ask
    for _ in range(6):
        lobby.tick()
    assert not lobby.specs and not any(look().values()) and a.specing is None and a.following is None
    lobby.spec(a, b.id)
    lobby.tick()
    assert lobby.specs
    # Going elsewhere or only following calls it off.
    for change in (lambda: lobby.walk(a, 20, 18), lambda: lobby.follow(a, c.id), lambda: lobby.leave(b)):
        put(a, 18, 18)
        lobby._stand_still(a)
        lobby.specs.clear()
        lobby.spec(a, b.id)
        change()
        for _ in range(30):
            lobby.tick()
            assert not lobby.specs
    lobby.join("P4")
    lobby.start(lobby.players[lobby.host])
    lobby.spec(a, c.id)
    lobby.tick()
    assert a.specing is None and not lobby.specs and lobby.state_for(a)["specs"] == []


def test_a_claw_spec_catches_someone_once_they_stop():
    lobby = Lobby("TEST", MAP)
    a, b = lobby.join("A"), lobby.join("B")
    a.gear = {"weapon": "claws", "shield": None, "cape": 0}
    put(a, 18, 18)
    put(b, 20, 18)
    lobby.spec(a, b.id)
    lobby.walk(b, 30, 18)
    for _ in range(9):
        lobby.tick()
        if lobby.specs:
            break
    assert a.emote == "claws" and lobby.specs[0].target == b.id and b.tile == (30, 18)


def test_claw_hits_look_like_the_real_ones():
    for seed in range(500):
        random.seed(seed)
        hits = game.claw_hits()
        assert len(hits) == 4 and all(type(hit) is int and 0 <= hit <= 60 for hit in hits)
        assert sum(hits) > 0


def with_jad(*fighters, count=6):
    lobby, players = with_dragon(count, kind="jad")
    for i, n in enumerate(fighters):
        put(players[n], 38 + i, 39)
        lobby.attack(players[n])
        assert players[n].fighting
    return lobby, players


def jad_attacks(lobby, kind, before=lambda: None):
    """One attack, from him starting it to it landing"""
    lobby.boss.health = lobby.boss.full
    lobby.boss.attack, lobby.boss.rest = None, 1
    lobby.tick()
    assert lobby.boss.attack["ticks"] == boss.WIND_UP
    lobby.boss.attack["kind"] = kind
    before()
    for _ in range(boss.WIND_UP):
        assert lobby.boss.attack["ticks"] > 0
        lobby.tick()


@pytest.mark.parametrize("first", range(len(boss.NAMES)))
def test_the_bosses_take_turns_from_the_first(first):
    lobby = Lobby("TEST", MAP)
    players = [lobby.join(f"P{i}") for i in range(5)]
    lobby.change_setting(players[0], "firstBoss", first)
    kinds, names = [], list(boss.NAMES)
    for n in range(2 * len(names)):
        for came in (False, True):  # A game too short for it does not use up its turn.
            lobby.start(players[0])
            if came:
                lobby._land_boss()
                kinds.append(lobby.boss.kind)
            lobby._finish("adventurers", "x")
            lobby.play_again(players[0])
        lobby.practise(players[0], random.choice(names))  # Nor does practice.
    assert kinds == (names[first:] + names[:first]) * 2


def test_two_hits_off_prayer_kill_and_everyone_hears():
    lobby, (imp, a, b, c, *_) = with_jad(1, 2)
    for _ in range(2):  # Blocking never adds up.
        jad_attacks(lobby, "ranged", lambda: [setattr(p, "prayer", "ranged") for p in (a, b)])
    a.prayer = None
    jad_attacks(lobby, "magic", lambda: setattr(b, "prayer", "magic"))
    assert a.alive and a.jad_hits == 1 and b.jad_hits == 0
    assert {x["id"]: x["blocked"] for x in lobby.state_for(a)["boss"]["attack"]["on"]} == {a.id: False, b.id: True}
    a.inbox.clear()
    jad_attacks(lobby, "ranged", lambda: lobby.pray(a, "ranged"))
    assert a.jad_hits == 1 and b.jad_hits == 1  # The wrong prayer is no better than none.
    jad_attacks(lobby, "magic")
    assert not a.alive and a.known_dead and b.alive
    assert any(line["text"] == f"{a.name} was killed by TzTok-Jad!" for line in c.inbox)
    # Nobody can report it, and the magic ball still has it as this round's.
    put(b, *a.tile)
    assert lobby.body_in_reach(b) is None
    lobby.report(b)
    assert lobby.phase == "play"
    assert {"id": a.id, "alive": False, "known": False} in lobby.vitals()
    lobby.pray(a, "magic")
    assert a.prayer is None


def test_jads_attack_follows_those_he_started_it_on():
    lobby, (imp, a, b, *_) = with_jad(1)
    put(b, 39, 39)

    def run():
        lobby.walk(a, 30, 39)
        lobby.attack(b)  # Too late to be in it

    jad_attacks(lobby, "ranged", run)
    assert a.jad_hits == 1 and b.jad_hits == 0
    for _ in range(4):
        lobby.tick()
    assert not a.fighting
    b.fighting = False
    lobby.boss.attack, lobby.boss.rest = None, 1
    for _ in range(9):
        lobby.tick()
    assert lobby.boss.attack is None  # He leaves those who only pass by alone.


def test_prayers_are_only_for_jad():
    lobby, (imp, a, far, *_) = with_jad(1)
    for bad in (None, "melee", 5, [], {}):
        lobby.pray(a, bad)
        assert a.prayer is None
    lobby.pray(far, "magic")
    assert far.prayer is None
    lobby.pray(a, "magic")
    assert lobby.state_for(a)["you"]["prayer"] == "magic"
    assert {p["id"]: p["prayer"] for p in lobby.state_for(a)["players"]}[a.id] == "magic"
    lobby.pray(a, "ranged")
    assert a.prayer == "ranged"
    lobby.pray(a, "ranged")
    assert a.prayer is None
    lobby.pray(a, "magic")
    lobby.boss.health = 1
    a.swing_wait = 0
    for _ in range(60):
        lobby.tick()
        if lobby.boss_slain:
            break
    lobby.tick()
    assert a.prayer is None and not lobby.state_for(a)["you"]["canPray"]
    dragon, (_, a, *_) = with_dragon()
    put(a, 38, 39)
    dragon.pray(a, "magic")
    assert a.prayer is None


def test_jad_hits_pkers_too_and_that_can_end_the_game():
    lobby, (imp, *_) = with_jad(0)
    imp.jad_hits = 1
    jad_attacks(lobby, "magic")
    assert not imp.alive and lobby.phase == "over" and lobby.winner == "adventurers"


def test_a_meeting_calls_off_jads_attack():
    lobby, (_, a, b, *_) = with_jad(1)
    a.jad_hits = 1
    lobby.boss.rest = 1
    lobby.tick()
    assert lobby.boss.attack
    lobby._call_meeting("x")
    lobby._resume()
    assert lobby.boss.attack is None
    for _ in range(10):
        lobby.tick()
    assert a.alive


def test_jads_attack_is_only_seen_from_near_him():
    lobby, (_, a, far, *_) = with_jad(1)
    lobby.boss.rest = 1
    lobby.tick()
    assert lobby.state_for(a)["boss"]["attack"]["on"] == [{"id": a.id, "blocked": None}]
    assert lobby.state_for(far)["boss"]["attack"] is None


@pytest.mark.parametrize("weapon, hits", [("claws", 4), ("dds", 2), ("voidwaker", 1), ("godsword", 1), ("scythe", 3), ("shadow", 1), ("twistedbow", 1), ("bowfa", 1), ("blowpipe", 1), ("trident", 1), ("whip", 1), ("scimitar", 1), ("maul", 2), ("warhammer", 1), ("zaryte", 1), ("dinhs", 1), ("darkbow", 2), ("shortbow", 2), ("fang", 1)])
def test_each_weapon_has_a_spec_of_its_own(weapon, hits):
    lobby = Lobby("TEST", MAP)
    a, b = lobby.join("A"), lobby.join("B")
    put(a, 18, 18)
    put(b, 19, 18)
    for other in (None, "greataxe", "staff"):
        a.gear = {"weapon": other, "shield": None, "cape": 0}
        lobby.spec(a, b.id)
        assert a.specing is None
    a.gear = {"weapon": weapon, "shield": None, "cape": 0}
    lobby.spec(a, b.id)
    lobby.tick()
    (spec,) = lobby.state_for(b)["specs"]
    assert spec["kind"] == a.emote == weapon and len(spec["hits"]) == hits
    for _ in range(game.SPEC_LENGTH):
        lobby.tick()
    assert a.emote is None and not lobby.specs and b.alive
    if weapon in ("voidwaker", "zaryte"):
        assert all(game.SPECS[weapon]()[0] > 0 for _ in range(200))


def test_only_the_hardest_hits_get_the_max_splat():
    for kind, hits, best in (
        ("claws", [48, 24, 12, 13], [True] * 4),
        ("claws", [47, 23, 11, 12], [False] * 4),
        ("claws", [0, 48, 24, 25], [False, True, True, True]),
        ("claws", [0, 0, 0, 56], [False, False, False, True]),
        ("claws", [0, 0, 1, 1], [False] * 4),
        ("dds", [48, 0], [True, False]),
        ("voidwaker", [105], [True]),
        ("voidwaker", [104], [False]),
        ("godsword", [85], [True]),
        ("scythe", [50, 24, 12], [True, False, True]),
        ("shadow", [75], [True]),
        ("twistedbow", [89], [False]),
        ("bowfa", [66], [True]),
        ("darkbow", [48, 47], [True, False]),
        ("shortbow", [0, 32], [False, True]),
        ("fang", [50], [True]),
        ("fang", [49], [False]),
    ):
        assert game.best_hits(kind, hits) == best
    # Those really are the most that each can do.
    random.seed(1)
    for kind, roll in game.SPECS.items():
        rolls = [(hits := roll(), game.best_hits(kind, hits)) for _ in range(20000)]
        most = max(max(hits) for hits, _ in rolls)
        assert any(best[hits.index(most)] for hits, best in rolls if most in hits)


@pytest.mark.parametrize("weapon, reach", [("shadow", 8), ("twistedbow", 10), ("bowfa", 10), ("blowpipe", 7), ("trident", 8), ("zaryte", 10), ("darkbow", 10), ("shortbow", 7), ("maul", 1), ("dinhs", 1), ("scythe", 1)])
def test_the_shadow_and_twisted_bow_shoot_from_a_distance(weapon, reach):
    lobby = Lobby("TEST", MAP)
    a, b = lobby.join("A"), lobby.join("B")
    row = next(
        [(x + i, y) for i in range(13)]
        for y in range(lobby.map.height)
        for x in range(lobby.map.width - 13)
        if all(lobby.map.is_open(x + i, y) and (x + i, y) in lobby.map.sight_from(x, y, 12) for i in range(13)) and len(lobby.map.find_path((x, y), (x + 12, y))) == 12
    )
    put(a, *row[0])
    put(b, *row[12])
    a.gear = {"weapon": weapon, "shield": None, "cape": 0}
    lobby.spec(a, b.id)
    for _ in range(20):
        lobby.tick()
        if lobby.specs:
            break
    assert lobby.specs and 1 <= game.apart(a.tile, b.tile) <= reach
    if reach > 1:
        assert game.apart(a.tile, b.tile) >= reach - 2  # As soon as they can
    assert a.facing == (1, 0)
    if reach > 1:
        # And from the spot if they are near enough already
        for _ in range(game.SPEC_LENGTH + 1):
            lobby.tick()
        here = a.tile
        lobby.spec(a, b.id)
        lobby.tick()
        assert a.tile == here and lobby.specs
