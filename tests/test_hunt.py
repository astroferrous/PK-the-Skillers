"""The Barrows with PKers. test_barrows.py has the map, the fights and the race."""

import json
import random

import pytest
from test_barrows import MAP, NUMBER, PLACE, do_crypt, go, waiting, win_fight

import barrows
import game
from barrows import BROTHERS, FULL, ROUTE
from game import GameError, Lobby, apart

BRAZIERS = MAP.repairs["lights"]


def hunting(count=6, pkers=1):
    lobby, players = waiting(count)
    lobby.change_setting(players[0], "barrows", 1)
    lobby.change_setting(players[0], "imposters", pkers)
    lobby.start(players[0])
    bad = [p for p in players if p.imposter]
    good = [p for p in players if not p.imposter]
    for p in players:
        p.kill_wait = 0
    lobby.sabotage_wait = 0
    return lobby, bad, good


def runner(lobby, player):
    return lobby.hunt.runners[player.id]


def view(lobby, player):
    return lobby.state_for(player)["race"]


def said(player):
    return " ".join(line["text"] for line in player.inbox)


def put(lobby, player, key):
    player.x, player.y = PLACE["brothers"][key]["land"]


def finish_routes(lobby, players):
    for p in players:
        runner(lobby, p).beaten = list(runner(lobby, p).route)
    lobby.tick()


# ----- Setting up -----


def test_the_host_picks_the_game_and_it_needs_enough_players():
    lobby, players = waiting(3)
    host = players[0]
    assert lobby.race and not lobby.hunt
    with pytest.raises(GameError, match="host"):
        lobby.change_setting(players[1], "barrows", 1)
    lobby.change_setting(host, "barrows", 1)
    assert lobby.hunt and not lobby.race and view(lobby, host)["hunt"]
    with pytest.raises(GameError, match="4 players"):
        lobby.start(host)
    lobby.add_bot(host)
    assert len(lobby.players) == 4
    lobby.change_setting(host, "map", 0)
    assert lobby.crypts is None
    lobby.change_setting(host, "map", NUMBER)
    assert lobby.hunt
    lobby.change_setting(host, "barrows", 0)
    assert list(lobby.players.values()) == players and "bots have left" in said(host)
    lobby.start(host)
    assert lobby.race and not any(p.imposter for p in players)


@pytest.mark.parametrize("count", range(4, 11))
def test_everyone_gets_a_route_and_together_they_cover_every_crypt(count):
    lobby, bad, good = hunting(count)
    routes = [runner(lobby, p).route for p in bad + good]
    assert all(len(r) == len(set(r)) == ROUTE and set(r) <= set(BROTHERS) for r in routes)
    visits = [sum(key in r for r in routes) for key in BROTHERS]
    assert min(visits) >= 1 and max(visits) - min(visits) <= 2
    for p in bad + good:
        assert view(lobby, p)["you"]["route"] == runner(lobby, p).route


def test_a_route_is_done_in_order():
    lobby, _, (a, *_) = hunting()
    first, second, *_ = route = runner(lobby, a).route
    go(lobby, a, "dig", PLACE["brothers"][second]["mound"])
    go(lobby, a, "search", PLACE["brothers"][second]["coffin"][0])
    assert runner(lobby, a).foe is None and f"{first}'s mound" in said(a)
    go(lobby, a, "climb", PLACE["brothers"][second]["stairs"])
    for i, key in enumerate(route):
        do_crypt(lobby, a, key)
        assert runner(lobby, a).beaten == route[: i + 1]
        assert lobby.state_for(a)["taskBar"] == {"done": i + 1, "total": ROUTE * 5}
    go(lobby, a, "dig", PLACE["brothers"][first]["mound"])
    go(lobby, a, "search", PLACE["brothers"][first]["coffin"][0])
    assert runner(lobby, a).foe is None and "finished" in said(a)


def test_a_pkers_route_counts_for_nothing():
    lobby, (pker,), _ = hunting()
    do_crypt(lobby, pker, runner(lobby, pker).route[0])
    assert len(runner(lobby, pker).beaten) == 1 and lobby.task_progress()[0] == 0
    # But for their own kill count, which nobody else hears of
    assert "kill count is: 1" in said(pker) and not any("kill count" in said(p) for p in lobby.players.values() if p is not pker)


# ----- The chest -----


def test_skillers_win_by_opening_the_chest_once_every_route_is_done():
    lobby, (pker,), good = hunting()
    assert view(lobby, good[0])["you"]["found"] is None
    finish_routes(lobby, good[:-1])
    assert not lobby.hunt.opened
    finish_routes(lobby, good)
    assert lobby.phase == "play" and lobby.hunt.opened
    tunnel = PLACE["brothers"][lobby.hunt.tunnel]
    for p in (good[0], pker):
        assert view(lobby, p)["you"]["found"] == lobby.hunt.tunnel
        go(lobby, p, "dig", tunnel["mound"])
        go(lobby, p, "search", tunnel["coffin"][0])
        assert p.tile == lobby.hunt.entry
        go(lobby, p, "open", PLACE["chest"][0], 400)
        assert runner(lobby, p).foe.kind == "guard"
        win_fight(lobby, p)
    go(lobby, pker, "open", PLACE["chest"][0])
    assert lobby.phase == "play" and "PKer" in pker.inbox[-1]["text"]
    go(lobby, good[0], "open", PLACE["chest"][0])
    assert lobby.phase == "over" and lobby.winner == "adventurers" and good[0].name in lobby.win_reason
    summary = lobby.state_for(pker)["summary"]
    assert summary["hunt"] and all(row["parts"] == ROUTE for row in summary["players"])
    lobby.play_again(lobby.players[lobby.host])
    assert lobby.hunt and lobby.hunt.runners == {} and not lobby.hunt.opened


def test_ghosts_finish_their_route_but_cannot_open_the_chest():
    lobby, (pker,), (a, b, *rest) = hunting()
    lobby.hunt.wake(a, "Torag", PLACE["brothers"]["Torag"]["rise"])
    pker.x, pker.y = a.tile
    lobby.kill(pker, a.id)
    assert not a.alive and runner(lobby, a).foe is None and lobby.bodies[0].id == a.id
    lobby.bodies.clear()
    for key in runner(lobby, a).route:
        go(lobby, a, "dig", PLACE["brothers"][key]["mound"])
        go(lobby, a, "search", PLACE["brothers"][key]["coffin"][0])
        put(lobby, b, key)
        assert view(lobby, a)["foes"] and not view(lobby, b)["foes"]  # Only ghosts see a ghost's fight.
        win_fight(lobby, a)
        go(lobby, a, "climb", PLACE["brothers"][key]["stairs"])
    assert lobby.task_progress()[0] == ROUTE
    assert game.progress.count_of(a.skills, "ghostTasks") == ROUTE and not game.progress.count_of(b.skills, "ghostTasks")
    finish_routes(lobby, [a, b, *rest])
    a.x, a.y = PLACE["rise"]
    go(lobby, a, "open", PLACE["chest"][0])
    assert lobby.phase == "play" and runner(lobby, a).foe is None


def test_pkers_win_once_they_match_the_skillers_and_lose_if_thrown_out():
    lobby, (pker,), good = hunting(4)
    for victim in good[:2]:
        pker.kill_wait = 0
        pker.x, pker.y = victim.tile
        lobby.kill(pker, victim.id)
    assert lobby.phase == "over" and lobby.winner == "imposters"
    lobby, (pker,), good = hunting(5)
    pker.alive = False
    lobby._check_winner()
    assert lobby.winner == "adventurers"


# ----- Bodies and meetings -----


def test_a_body_in_a_crypt_is_there_to_be_found_and_everyone_returns_to_the_camp():
    lobby, (pker,), (a, b, *rest) = hunting()
    put(lobby, a, "Verac")
    put(lobby, pker, "Verac")
    lobby.kill(pker)
    assert not a.alive and not lobby.state_for(b)["bodies"]
    key = "Verac"
    go(lobby, b, "dig", PLACE["brothers"][key]["mound"])
    assert lobby.state_for(b)["you"]["body"] == a.name
    lobby.hunt.wake(b, "Ahrim", b.tile)
    before = list(runner(lobby, b).beaten)
    lobby.report(b)
    assert lobby.phase == "meeting" and view(lobby, b)["foes"] == []
    lobby._resume()
    assert all(p.tile in MAP.spawns for p in lobby.players.values())
    assert runner(lobby, b).foe is None and runner(lobby, b).beaten == before and b.prayer is None


def test_the_bell_works_here_but_not_in_a_race():
    lobby, _, (a, *_) = hunting()
    lobby.bell_wait = 0
    go(lobby, a, "bell", MAP.bell)
    assert lobby.phase == "meeting"
    lobby, players = waiting(2)
    lobby.start(players[0])
    lobby.bell_wait = 0
    go(lobby, players[0], "bell", MAP.bell)
    assert lobby.phase == "play" and not lobby.state_for(players[0])["you"]["bell"]


def test_a_brother_only_knocks_you_out():
    lobby, _, (a, *_) = hunting()
    put(lobby, a, "Dharok")
    lobby.hunt.wake(a, "Dharok", a.tile)
    lobby.hunt.die(a, runner(lobby, a), BROTHERS["Dharok"])
    assert a.alive and lobby.hunt.mound(a.tile) == "Dharok" and runner(lobby, a).health == FULL
    lobby.hunt.wake(a, "Karil", a.tile, "restless")
    lobby.hunt.die(a, runner(lobby, a), BROTHERS["Karil"])
    assert a.alive and a.tile in MAP.spawns and not lobby.bodies


# ----- What PKers can do -----


def test_passages_join_the_crypts_in_pairs_for_pkers_only():
    lobby, (pker,), (a, *_) = hunting()
    for key in BROTHERS:
        spot = PLACE["brothers"][key]["passage"]
        assert MAP.is_open(*spot) and MAP.room_at(*spot) == f"{key}'s crypt"
        for p in (a, pker):
            p.x, p.y = spot
            p.trapdoor_wait = 0
        lobby.hunt.wake(pker, key, spot)
        lobby.use_trapdoor(a)
        assert a.tile == tuple(spot) and lobby.state_for(a)["you"]["trapdoor"] is None
        there = lobby.state_for(pker)["you"]["trapdoor"]
        lobby.use_trapdoor(pker)
        assert MAP.room_at(*pker.tile) == there != f"{key}'s crypt" and runner(lobby, pker).foe is None
        pker.trapdoor_wait = 0
        lobby.use_trapdoor(pker)
        assert pker.tile == tuple(spot)


def test_snuffed_candles_only_matter_underground_until_relit_at_the_camp():
    lobby, (pker,), (a, b, *_) = hunting()
    put(lobby, a, "Karil")
    put(lobby, pker, "Karil")
    wide = lobby.sight(a)
    lobby.start_sabotage(a, "lights")
    assert lobby.sabotage is None
    lobby.start_sabotage(pker, "lights")
    assert len(lobby.sight(a)) < 25 < len(wide) and lobby.sight(pker) == wide
    assert lobby.vision(b) == lobby.settings["vision"]
    assert len(BRAZIERS) == 2
    for spot in BRAZIERS:
        go(lobby, b, "repair", spot)
    assert lobby.sabotage is None and lobby.sight(a) == wide


def test_a_cave_in_shuts_one_mound_both_ways_for_a_while():
    lobby, (pker,), (a, b, c, *_) = hunting()
    here = PLACE["brothers"]["Torag"]
    put(lobby, a, "Torag")
    b.x, b.y = here["mound"]
    for bad in ("Camp", None, 3, ["Torag"]):
        lobby.start_sabotage(pker, "caveIn", bad)
    assert lobby.teleblock is None
    lobby.start_sabotage(pker, "caveIn", "Torag")
    assert view(lobby, a)["caveIn"]["key"] == view(lobby, pker)["caveIn"]["key"] == view(lobby, b)["caveIn"]["key"] == "Torag"
    assert view(lobby, c)["caveIn"] is None  # Too far off to see it
    assert lobby.state_for(a)["teleblock"] is None
    go(lobby, a, "climb", here["stairs"])
    go(lobby, b, "dig", here["mound"])
    assert lobby.hunt.crypt(a) == "Torag" and lobby.hunt.mound(b.tile) == "Torag" and "cave-in" in said(a)
    for _ in range(game.CAVE_IN_LENGTH):
        lobby.tick()
    go(lobby, a, "climb", here["stairs"])
    assert lobby.hunt.mound(a.tile) == "Torag"


def test_a_restless_brother_comes_for_two_people_and_counts_for_nothing():
    pkers_hit = 0
    for seed in range(40):
        random.seed(seed)
        lobby, (pker,), good = hunting()
        lobby.start_sabotage(pker, "restless")
        hit = [p for p in [pker, *good] if runner(lobby, p).foe]
        assert len(hit) == 2 and any(not p.imposter for p in hit)
        pkers_hit += pker in hit
        assert lobby.sabotage_wait > 0
        if seed < 4:
            assert all(apart(runner(lobby, p).foe.tile, p.tile) <= 1 for p in hit)
            for p in hit:
                win_fight(lobby, p)
                assert runner(lobby, p).beaten == [] and "kill count" not in said(p)
    assert 2 < pkers_hit < 25  # So being attacked proves nothing.


@pytest.mark.parametrize("kind", ["dragon", "teleblock", "events", "nonsense", None, 3])
def test_the_other_maps_sabotages_do_nothing_here(kind):
    lobby, (pker,), _ = hunting()
    lobby.start_sabotage(pker, kind, "Torag")
    assert lobby.sabotage is lobby.teleblock is None and not any(p.visitor for p in lobby.players.values())


def test_and_these_do_nothing_on_the_other_maps():
    lobby = Lobby("TEST", game.MAPS[0])
    players = [lobby.join(f"P{i}") for i in range(4)]
    lobby.start(players[0])
    lobby.sabotage_wait = 0
    pker = next(p for p in players if p.imposter)
    for kind in ("caveIn", "restless"):
        lobby.start_sabotage(pker, kind, "Torag")
    assert lobby.sabotage is lobby.teleblock is None and lobby.sabotage_wait == 0


def test_nobody_climbs_out_while_frozen():
    lobby, _, (a, *_) = hunting()
    here = PLACE["brothers"]["Ahrim"]
    a.x, a.y = next(t for t in MAP.within_steps(tuple(here["land"]), 3) if apart(t, here["stairs"]) <= 1)
    a.frozen = 10
    lobby.go_and_do(a, "climb", *here["stairs"])
    lobby.tick()
    assert lobby.hunt.crypt(a) == "Ahrim"


# ----- Secrets -----


def check_secrets(lobby):
    for p in lobby.players.values():
        state = lobby.state_for(p)
        text = json.dumps(state)
        race = state["race"]
        assert race["standings"] == []
        if lobby.phase == "over":
            continue
        if race["you"] and not lobby.hunt.opened:
            assert race["you"]["found"] is None
        if race["you"]:
            assert {tuple(d) for d in race["you"]["doors"]} == runner(lobby, p).known
        if not p.alive:
            continue
        sight = lobby.sight(p)
        for entry in state["roster"]:
            if not p.imposter:
                assert entry["imposter"] is None
            if entry["out"]:
                assert lobby.players[entry["id"]].known_dead
        for other in state["players"]:
            assert other["id"] == p.id or (lobby.players[other["id"]].alive and (other["x"], other["y"]) in sight)
        for body in state["bodies"]:
            assert (body["x"], body["y"]) in sight
        for foe in race["foes"]:
            assert foe["id"] == p.id or ((foe["x"], foe["y"]) in sight and lobby.players[foe["id"]].alive)
            assert "kind" not in foe  # Restless or not
        if race["caveIn"] and not p.imposter:
            key = race["caveIn"]["key"]
            assert lobby.hunt.crypt(p) == key or tuple(PLACE["brothers"][key]["mound"]) in sight
        assert "tunnel" not in text.lower() or lobby.hunt.opened or "tunnel" in json.dumps(state["you"]).lower() + json.dumps(race["near"]).lower()


@pytest.mark.parametrize("seed", range(8))
def test_random_games_never_leak_or_break(seed):
    random.seed(seed)
    lobby, bad, good = hunting(random.randint(6, 10), 2)
    lobby.leave = lambda p: None
    everyone = bad + good
    for p in everyone:  # Shorter, so that some get to the chest
        runner(lobby, p).route = runner(lobby, p).route[: 1 + seed % 2]
    for turn in range(700):
        for p in everyone:
            roll = random.random()
            near = view(lobby, p)["near"]
            if near and roll < 0.4:
                pick = random.choice(near)
                lobby.go_and_do(p, pick["action"], pick["x"], pick["y"])
            elif roll < 0.5:
                key = lobby.hunt.tunnel if lobby.hunt.opened else lobby.hunt.next_on(runner(lobby, p)) or "Ahrim"
                lobby.go_and_do(p, "dig", *PLACE["brothers"][key]["mound"])
            elif roll < 0.55:
                lobby.walk(p, p.x + random.randint(-7, 7), p.y + random.randint(-7, 7))
            elif roll < 0.62 and lobby.foe(p):
                lobby.pray(p, BROTHERS[lobby.foe(p).key]["style"])
            elif roll < 0.63:
                lobby.kill(p)
                lobby.freeze(p)
            elif roll < 0.66:
                lobby.start_sabotage(p, random.choice(["lights", "caveIn", "restless", "dragon"]), random.choice(list(BROTHERS)))
                lobby.use_trapdoor(p)
            elif roll < 0.67:
                random.choice([lobby.report, lobby.ring_bell, lobby.repair])(p)
            elif roll < 0.7 and lobby.phase == "meeting":
                lobby.vote(p, random.choice([None, random.choice(everyone).id]))
        lobby.tick()
        for p in everyone:
            assert not p.alive or (MAP.is_open(*p.tile) and p.tile not in lobby.hunt.locked)
            assert 0 < runner(lobby, p).health <= FULL
        if turn % 5 == 0:
            check_secrets(lobby)
        if lobby.phase == "over":
            break
    assert lobby.phase == "over" or any(runner(lobby, p).beaten for p in everyone)
