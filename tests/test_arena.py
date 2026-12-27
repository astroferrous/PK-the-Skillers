"""The PvP arena: teams, health, sharks, special attacks and who wins."""

import random
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import arena
import boss
import game
from game import GameError, Lobby

NUMBER = next(i for i, m in enumerate(game.MAPS) if m.arena)
MAP = game.MAPS[NUMBER]


def everything(player):
    for i in range(game.progress.WINS, len(player.skills)):
        player.skills[i] = 9


def lobby_of(count, start=True):
    lobby = Lobby("TEST", game.MAPS[0])
    people = [lobby.join(f"P{i}") for i in range(count)]
    lobby.change_setting(people[0], "map", NUMBER)
    for p in people:
        everything(p)
    if start:
        lobby.start(people[0])
        assert lobby.phase == "play"
    return lobby, people


def face(a, b, apart=1):
    """Stand them that many tiles from each other, in the open"""
    (a.x, a.y), (b.x, b.y) = (10, 11), (10 + apart, 11)


def fighter(lobby, player):
    return lobby.arena.fighters[player.id]


def wield(lobby, player, item):
    """Any weapon at all, as if they had brought it"""
    if item is None:
        player.gear = {**player.gear, "weapon": None}  # Nobody can choose this.
        return
    player.loadout = [item, *[w for w in arena.WEAPONS if w != item][:3]]
    lobby.arena.swap(player, item)


def test_the_map_is_fair_and_nobody_can_get_stuck():
    tiles = {(x, y) for y in range(MAP.height) for x in range(MAP.width) if MAP.is_open(x, y)}
    assert set(MAP._anywhere()) == tiles and MAP.banks
    assert all(row == row[::-1] for row in MAP.floor + MAP.objects)
    left, right = MAP.arena
    assert len(set(left)) == len(set(MAP.spawns)) == 10 and {*left, *right, *MAP.spawns} <= tiles
    assert [(MAP.width - 1 - x, y) for x, y in left] == right


def test_the_host_picks_the_teams():
    lobby, (a, b, c) = lobby_of(3, start=False)
    assert [p.team for p in (a, b, c)] == [1, 2, 1]
    with pytest.raises(GameError, match="host"):
        lobby.pick_team(b, a.id, 2)
    for who, team in ((c.id, 3), (c.id, "2"), (99, 2), (None, 2), (c.id, True), ([], 1)):
        lobby.pick_team(a, who, team)
    assert c.team == 1
    lobby.pick_team(a, b.id, 1)
    with pytest.raises(GameError, match="Team 2"):
        lobby.start(a)
    lobby.pick_team(a, c.id, 2)
    assert [r["team"] for r in lobby.state_for(b)["roster"]] == [1, 1, 2]
    lobby.start(a)
    assert a.tile in MAP.arena[0] and c.tile in MAP.arena[1]
    lobby.pick_team(a, c.id, 1)
    assert c.team == 2  # Too late
    assert not any(p.imposter or p.tasks for p in (a, b, c))


def test_teams_mean_nothing_on_the_other_maps():
    lobby = Lobby("TEST", game.MAPS[0])
    a, b = lobby.join("A"), lobby.join("B")
    lobby.pick_team(a, b.id, 1)
    assert b.team == 2 and lobby.state_for(a)["arena"] is None and lobby.state_for(a)["roster"][0]["team"] is None


def test_everyone_has_200_health_and_20_sharks_for_50_each():
    lobby, (a, b) = lobby_of(2)
    me = fighter(lobby, a)
    assert (me.health, me.sharks, me.special) == (200, 20, 100)
    lobby.arena.eat(a)
    assert me.sharks == 20  # Not hungry
    me.health = 100
    lobby.arena.eat(a)
    lobby.arena.eat(a)  # Mouth full
    assert (me.health, me.sharks) == (150, 19) and a.swing_wait == arena.EAT_WAIT
    for _ in range(arena.EAT_WAIT):
        lobby.tick()
    me.health = 170
    lobby.arena.eat(a)
    assert (me.health, me.sharks) == (200, 18)
    me.sharks, me.health, me.eat_wait = 0, 50, 0
    lobby.arena.eat(a)
    assert me.health == 50


def test_a_special_attack_costs_half_and_comes_back_2_a_second():
    lobby, (a, b) = lobby_of(2)
    me = fighter(lobby, a)
    face(a, b)
    wield(lobby, a, "voidwaker")
    lobby.arena.ready_special(a, True)
    lobby.arena.attack(a, b.id)
    lobby.tick()
    assert me.special == 50 and not me.armed and lobby.specs[0].special
    assert 35 <= 200 - fighter(lobby, b).health <= 105
    lobby.arena.stop(a)
    lobby.arena.stop(b)
    for _ in range(10):  # 6 seconds
        lobby.tick()
    assert me.special == pytest.approx(62)
    me.special = 49
    lobby.arena.ready_special(a, True)
    assert not me.armed
    me.special = 100
    wield(lobby, a, "greataxe")
    lobby.arena.ready_special(a, True)
    assert not me.armed  # It has none.


@pytest.mark.parametrize("item", [None, *arena.WEAPONS])
def test_usual_attacks_hit_much_lower_than_special_ones(item):
    lobby, (a, b) = lobby_of(2)
    me, other = fighter(lobby, a), fighter(lobby, b)
    wield(lobby, a, item)
    assert a.gear["weapon"] == item
    usual = [lobby.arena.strike(a, me, b) for _ in range(300)]
    most = arena.WEAPONS.get(item, arena.FISTS).most
    assert 0 <= min(usual) and max(usual) <= most
    if item in arena.NO_SPECIAL:
        return
    special = []
    for _ in range(300):
        me.special, me.armed = 100, True
        special.append(lobby.arena.strike(a, me, b))
        assert me.special == (75 if item in ("staff", "fang") else 50)
    assert max(special) > max(usual)
    if item != "staff":  # Whose special attack is ice barrage
        assert sum(special) > 1.8 * sum(usual)


def test_every_weapon_is_in_the_arena():
    weapons = {name for name, item in game.progress.ITEMS.items() if item["slot"] == "weapon"}
    assert set(arena.WEAPONS) == weapons and set(game.SPECS) == weapons - arena.NO_SPECIAL - {"staff"}


@pytest.mark.parametrize("item, reach", [("whip", 1), ("staff", 6), ("shadow", 6), ("twistedbow", 6), ("blowpipe", 6)])
def test_staves_and_bows_reach_6_tiles_and_melee_1(item, reach):
    lobby, (a, b) = lobby_of(2)
    wield(lobby, a, item)
    face(a, b, reach)
    assert lobby.arena.in_reach(a, b)
    face(a, b, reach + 1)
    assert not lobby.arena.in_reach(a, b)
    lobby.arena.attack(a, b.id)
    b.away = 99  # So that they do not hit back
    lobby.tick()
    lobby.tick()
    assert a.x > 10 and lobby.arena.in_reach(a, b)  # They walked up.


def test_only_bows_and_staves_reach_farther_against_group_content():
    lobby = Lobby("TEST", game.MAPS[0])
    a = lobby.join("A")
    lobby.practise(a, "kbd")
    x, y = lobby.boss.tile
    for item, far in ((None, 2), ("whip", 2), ("staff", 3), ("trident", 3), ("twistedbow", 3), ("bowfa", 3), ("darkbow", 3), ("shortbow", 3), ("harpoon", 2), ("blowpipe", 3), ("zaryte", 3), ("maul", 2)):
        a.gear = {**a.gear, "weapon": item}
        assert lobby.boss_reach(a) == far
        for apart in (far, far + 1):
            a.x, a.y = x + 1 + apart, y
            assert lobby.boss_in_reach(a) == (apart == far)
    assert boss.FAR_REACH == 3


def test_walls_stop_shots():
    lobby, (a, b) = lobby_of(2)
    wield(lobby, a, "twistedbow")
    a.x, a.y, b.x, b.y = 7, 6, 10, 6  # With a pillar between them
    assert not MAP.is_open(8, 6) and not lobby.arena.in_reach(a, b)


def test_no_shot_clips_a_wall():
    lobby, (a, b) = lobby_of(2)
    wield(lobby, a, "twistedbow")
    wield(lobby, b, "twistedbow")
    wall = lambda x, y: MAP.objects[int(y + 0.5)][int(x + 0.5)] == "#"
    floor = [(x, y) for y in range(MAP.height) for x in range(MAP.width) if MAP.is_open(x, y)]
    stopped = 0
    for here in floor[::7]:
        for there in MAP.sight_from(*here, 6):
            (a.x, a.y), (b.x, b.y) = here, there
            reaches = lobby.arena.in_reach(a, b)
            assert reaches == lobby.arena.in_reach(b, a)
            stopped += not reaches
            if reaches:
                along = [i / 97 for i in range(98)]
                assert not any(wall(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t) for t in along)
    assert stopped  # Some that could be seen could not be shot.


def test_someone_behind_a_wall_is_walked_to_and_not_hit():
    lobby, (a, b) = lobby_of(2)
    wield(lobby, a, "twistedbow")
    a.x, a.y, b.x, b.y = 7, 6, 10, 6
    b.away = 99
    lobby.arena.attack(a, b.id)
    for _ in range(12):
        before = lobby.arena.fighters[b.id].health
        lobby.tick()
        if lobby.arena.fighters[b.id].health < before or a.swing_wait:
            break
    assert MAP.clear_shot(a.tile, b.tile) and a.tile != (7, 6)


def test_you_can_only_attack_the_other_team():
    lobby, (a, b, c) = lobby_of(3)
    face(a, c)
    for bad in (c.id, a.id, 99, None, "2", [], True):
        lobby.arena.attack(a, bad)
        assert fighter(lobby, a).target is None
    lobby.arena.attack(a, b.id)
    assert fighter(lobby, a).target == b.id
    lobby.walk(a, 12, 11)
    assert fighter(lobby, a).target is None


def test_weapons_are_lent_only_for_the_fight():
    lobby, (a, b) = lobby_of(2, start=False)
    a.skills = game.progress.none()
    a.gear["shield"] = "defender"
    lobby.start(a)
    for item in arena.WEAPONS:
        wield(lobby, a, item)
        assert a.gear["weapon"] == item
    wield(lobby, a, "whip")
    assert a.gear["shield"] == "defender"
    lobby._finish("team1", "")
    assert a.gear["weapon"] is None and sum(a.skills) == game.progress.count_of(a.skills, "arenaWins") == 1
    lobby.play_again(a)
    a.at_bank = True
    with pytest.raises(GameError):
        lobby.wield(a, "weapon", "scythe")


def test_everyone_picks_4_weapons_and_can_use_only_those():
    lobby, (a, b) = lobby_of(2, start=False)
    assert {w["item"] for w in lobby.state_for(a)["arena"]["weapons"]} == set(arena.WEAPONS)
    assert arena.is_loadout(a.loadout) and len(a.loadout) == 4
    mine = ["scythe", "bowfa", "maul", "staff"]
    lobby.pick_loadout(a, mine)
    for bad in (None, "whip", 4, {}, [], mine[:3], [*mine, "whip"], ["maul", "maul", "staff", "whip"], ["whip", "dds", "staff", "defender"], ["whip", "dds", "staff", None], ["whip", "dds", "staff", []]):
        lobby.pick_loadout(a, bad)
        assert a.loadout == mine
    lobby.start(a)
    assert a.gear["weapon"] == "scythe" and b.gear["weapon"] == arena.LOADOUT[0]  # The first is in hand.
    assert lobby.state_for(a)["arena"]["loadout"] == mine and lobby.state_for(a)["arena"]["weapons"] == []
    for item in mine[::-1]:
        lobby.arena.swap(a, item)
        assert a.gear["weapon"] == item
    for bad in ("whip", "nothing", "defender", None, 3, [], {}):
        lobby.arena.swap(a, bad)
        assert a.gear["weapon"] == "scythe"
    lobby.pick_loadout(a, list(arena.LOADOUT))
    assert a.loadout == mine  # Too late
    late = lobby.join("Late")
    lobby.pick_loadout(late, mine[::-1])
    assert late.loadout == mine[::-1]  # For the next game


def test_bots_bring_something_for_near_and_far():
    for _ in range(200):
        weapons = arena.random_loadout()
        assert arena.is_loadout(weapons) and "dinhs" not in weapons
        assert {arena.WEAPONS[w].reach for w in weapons} == {arena.SHORT, arena.FAR}


def test_a_shield_goes_away_for_two_hands_and_gear_comes_back_after():
    lobby, (a, b) = lobby_of(2, start=False)
    a.gear = {"weapon": "whip", "shield": "elysian", "hat": "rangerhat", "cape": 0}
    lobby.start(a)
    wield(lobby, a, "scythe")
    assert a.gear["shield"] is None
    wield(lobby, a, "trident")
    assert a.gear["shield"] == "elysian"
    wield(lobby, a, "scythe")
    lobby.leave(b)
    assert lobby.winner == "team1" and a.gear == {"weapon": "whip", "shield": "elysian", "hat": "rangerhat", "cape": 0}


def test_the_staff_freezes_as_its_special_attack():
    lobby, (a, b) = lobby_of(2)
    random.seed(1)
    face(a, b, 4)
    wield(lobby, a, "staff")
    for _ in range(20):
        fighter(lobby, a).special, fighter(lobby, a).armed, a.swing_wait = 100, True, 0
        fighter(lobby, b).health = 200
        lobby.arena.attack(a, b.id)
        lobby.tick()
        if b.frozen:
            break
    assert b.frozen and lobby.casts and lobby.state_for(b)["casts"]
    was = b.tile
    lobby.walk(b, 20, 11)
    lobby.tick()
    assert b.tile == was


def test_ice_barrage_costs_a_quarter():
    lobby, (a, b) = lobby_of(2)
    me = fighter(lobby, a)
    a.loadout = ["staff", "whip", "maul", "dds"]
    lobby.arena.swap(a, "staff")
    assert lobby.state_for(a)["arena"]["you"]["cost"] == 25
    for left in (75, 50, 25, 0):
        lobby.arena.ready_special(a, True)
        assert me.armed == 1
        lobby.arena.strike(a, me, b)
        assert me.special == left and not me.armed
    lobby.arena.ready_special(a, True)
    assert not me.armed
    me.special = 30
    lobby.arena.ready_special(a, True)
    assert me.armed
    lobby.arena.swap(a, "whip")
    assert not me.armed and lobby.state_for(a)["arena"]["you"]["cost"] == 50  # Not enough for that one
    lobby.arena.ready_special(a, True)
    assert not me.armed


def test_the_fang_rarely_misses_and_never_hits_low():
    random.seed(1)
    hits = [arena.WEAPONS["fang"].hit() for _ in range(5000)]
    assert 0.01 < hits.count(0) / len(hits) < 0.035  # Two chances of 85%
    assert min(h for h in hits if h) == 4 and max(hits) == 22
    whip = [arena.WEAPONS["whip"].hit() for _ in range(5000)]
    assert whip.count(0) > 4 * hits.count(0) and min(h for h in whip if h) == 1


def test_switching_weapons_cancels_a_special_attack():
    lobby, (a, b) = lobby_of(2)
    me = fighter(lobby, a)
    a.loadout = ["maul", "whip", "staff", "dds"]
    lobby.arena.swap(a, "maul")
    for item in ("whip", "staff", "dds", "maul"):
        lobby.arena.ready_special(a, True)
        lobby.arena.ready_special(a, True)
        assert me.armed
        armed = me.armed
        lobby.arena.swap(a, a.gear["weapon"])
        lobby.arena.swap(a, "scythe")  # Which they did not bring
        assert me.armed == armed  # Neither is a switch.
        lobby.arena.swap(a, item)
        assert a.gear["weapon"] == item and not me.armed and me.special == 100


def test_the_last_team_standing_wins():
    lobby, (a, b, c, d) = lobby_of(4)
    a.skills = game.progress.none()
    before = [list(p.skills) for p in (a, b, c, d)]
    wield(lobby, a, "voidwaker")
    for foe in (b, d):
        assert lobby.phase == "play"
        face(a, foe)
        fighter(lobby, foe).health = 1
        a.swing_wait = 0
        fighter(lobby, a).special, fighter(lobby, a).armed = 100, True
        lobby.arena.attack(a, foe.id)
        lobby.tick()
        assert not foe.alive
    assert lobby.phase == "over" and lobby.winner == "team1"
    state = lobby.state_for(b)
    best = {p["id"]: p for p in state["summary"]["players"]}
    assert best[a.id]["felled"] == 2 and best[a.id]["dealt"] == 2
    for p, had in zip((a, b, c, d), before):
        if p in (a, c):
            had[game.progress.index_of("arenaWins")] += 1
        assert p.skills == had  # Nothing else counts.
    lobby.play_again(a)
    assert lobby.phase == "lobby" and all(p.alive for p in (a, b, c, d))


def test_someone_who_falls_can_be_seen_but_not_reported_and_can_still_chat():
    lobby, (a, b, c) = lobby_of(3)
    lobby.fall(c)
    c.x, c.y = a.x, a.y
    state = lobby.state_for(a)
    assert [body["id"] for body in state["bodies"]] == [c.id] and state["you"]["body"] is None
    assert not any(p["id"] == c.id for p in state["players"])
    lobby.report(a)
    assert lobby.phase == "play"
    a.inbox.clear()
    lobby.chat(c, "get them")
    assert a.inbox[-1]["text"] == "get them"
    lobby.arena.attack(c, b.id)
    lobby.arena.eat(c)
    assert lobby.state_for(c)["arena"]["you"] is None


def test_both_falling_at_once_is_a_draw():
    lobby, (a, b) = lobby_of(2)
    face(a, b)
    for p, foe in ((a, b), (b, a)):
        wield(lobby, p, "voidwaker")
        fighter(lobby, p).health, fighter(lobby, p).armed = 5, True
        lobby.arena.attack(p, foe.id)
    lobby.tick()
    assert lobby.phase == "over" and lobby.winner == "draw"


def test_time_runs_out():
    lobby, (a, b, c) = lobby_of(3)
    fighter(lobby, a).health = 1
    lobby.arena.left = 1
    lobby.tick()
    assert lobby.winner == "team1"  # Two against one
    lobby, (a, b) = lobby_of(2)
    lobby.arena.left = 1
    lobby.tick()
    assert lobby.winner == "draw"


def test_ten_wins_earn_the_pete_kayer_cape():
    cape = game.progress.QUEST_CAPE + 1 + list(game.progress.GOD_CAPES).index("Pete Kayer cape")
    lobby, (a, b, c, d) = lobby_of(4)
    for p in (a, b, c, d):
        p.skills = game.progress.none()
    for n in range(1, 11):
        late = lobby.join("Late")
        late.team = 1
        c.alive = False  # It still counts.
        assert not game.progress.may_wear(a.skills, cape)
        lobby._finish("team1", "")
        assert [game.progress.count_of(p.skills, "arenaWins") for p in (a, b, c, d, late)] == [n, 0, n, 0, 0]
        lobby.leave(late)
        lobby.play_again(a)
        lobby.start(a)
    assert [game.progress.may_wear(p.skills, cape) for p in (a, b, c, d)] == [True, False, True, False]
    assert any("Pete Kayer cape" in line["text"] for line in c.inbox)
    lobby._finish("draw", "")
    assert game.progress.count_of(a.skills, "arenaWins") == 10


@pytest.mark.parametrize("item, least", [("darkbow", 16), ("shortbow", 0)])
def test_both_bows_shoot_two_arrows_as_their_special_attack(item, least):
    lobby, (a, b) = lobby_of(2)
    wield(lobby, a, item)
    me = fighter(lobby, a)
    lobby.arena.strike(a, me, b)
    assert len(lobby.specs[-1].hits) == 1 and a.swing_wait == arena.WEAPONS[item].speed
    dealt = []
    for _ in range(300):
        me.special, me.armed = 100, True
        dealt.append(lobby.arena.strike(a, me, b))
        assert len(lobby.specs[-1].hits) == 2 and lobby.specs[-1].special
    assert min(dealt) >= least and max(dealt) <= sum(game.MOST[item])


def test_leaving_gives_up():
    lobby, (a, b) = lobby_of(2)
    lobby.leave(a)
    assert lobby.winner == "team2"


def test_there_is_no_group_content_or_practice_in_it():
    lobby, (a, b) = lobby_of(2, start=False)
    lobby.practise(a, "jad")
    assert lobby.boss is None
    lobby.change_setting(a, "boss", 1)
    lobby.start(a)
    for _ in range(30):
        lobby.tick()
    assert lobby.boss is None and lobby.phase == "play"


@pytest.mark.parametrize("count", [1, 4, 9])
def test_games_with_bots_finish(count):
    random.seed(count)
    lobby = Lobby("TEST", game.MAPS[0])
    me = lobby.join("Me")
    lobby.change_setting(me, "map", NUMBER)
    for _ in range(count):
        lobby.add_bot(me)
    lobby.start(me)
    bots = [p for p in lobby.players.values() if p.bot]
    assert all(p.gear["weapon"] for p in bots)
    for _ in range(arena.GAME_LENGTH + 5):
        lobby.tick()
        for p in lobby.players.values():
            lobby.state_for(p)
        if lobby.phase == "over":
            break
    assert lobby.phase == "over"
    assert all(p.gear == game.progress.bare() for p in bots)


def test_the_host_sets_the_health_and_sharks():
    lobby, (a, b) = lobby_of(2, start=False)
    for name, value in (("health", 90), ("sharks", 2), ("heal", 20), ("heal", 0), ("heal", 201), ("health", 1001), ("health", 9), ("sharks", 29), ("sharks", -1)):
        lobby.change_setting(a, name, value)
    lobby.start(a)
    me = fighter(lobby, a)
    assert (me.health, me.sharks, lobby.state_for(a)["arena"]["full"]) == (90, 2, 90)
    lobby.arena.eat(a)
    assert me.sharks == 2
    me.health = 60
    lobby.arena.eat(a)
    assert (me.health, me.sharks) == (80, 1)


def test_everyone_sees_the_last_kill_and_only_that_one():
    lobby, (a, b, c, d) = lobby_of(4)
    b.team = d.team = 2
    a.team = c.team = 1
    fallen = lobby.arena.fighters
    lobby.fall(b)
    fallen[b.id].health = 0
    lobby.tick()
    assert lobby.phase == "play" and lobby.state_for(a)["final"] == []
    fallen[d.id].health = 1
    d.away = 99
    face(a, d)
    lobby.arena.attack(a, d.id)
    for _ in range(80):
        if lobby.phase == "over":
            break
        lobby.tick()
    for p in (a, b, c, d):
        state = lobby.state_for(p)
        assert state["phase"] == "over" and state["final"] == [d.id]
        assert d.id in {body["id"] for body in state["bodies"]}
        assert state["arena"]["health"][d.id] == 0  # For the bar over them
        assert any(spec["target"] == d.id for spec in state["specs"])  # The blow that did it


def test_the_last_kill_is_shown_in_a_game_with_a_pker():
    lobby = Lobby("TEST", game.MAPS[0])
    pker, *others = [lobby.join(name) for name in "ABCD"]
    lobby.start(pker)
    for p in lobby.players.values():
        p.imposter = p is pker
    pker.kill_wait = 0
    first, last = others[:2]
    for victim in (first, last):
        assert lobby.state_for(others[2])["final"] == []
        victim.x, victim.y = pker.tile
        pker.kill_wait = 0
        lobby.kill(pker, victim.id)
        lobby.tick_count += 1
    assert lobby.phase == "over"
    for p in lobby.players.values():
        assert lobby.state_for(p)["final"] == [last.id]


def test_group_content_stays_for_its_last_blow():
    lobby = Lobby("TEST", game.MAPS[0])
    a = lobby.join("A")
    lobby.practise(a, "kbd")
    lobby._finish("imposters", "")
    assert lobby.boss is None and lobby.state_for(a)["boss"]["kind"] == "kbd"
    lobby.tick_count += game.LAST_LOOK
    assert lobby.state_for(a)["boss"] is None


def test_the_mauls_special_attack_does_not_wait_its_turn():
    lobby, (a, b) = lobby_of(2)
    face(a, b)
    wield(lobby, a, "maul")
    lobby.arena.attack(a, b.id)
    lobby.tick()
    assert a.swing_wait == 7 and len(lobby.specs) == 1
    lobby.tick()
    lobby.arena.ready_special(a, True)
    lobby.tick()
    assert [s.special for s in lobby.specs if s.by == a.id][-1]
    assert a.swing_wait == 5  # Their usual attack comes when it would have.
    was = fighter(lobby, a).special
    lobby.tick()
    assert fighter(lobby, a).special > was  # Only once
    # Not even a mouthful of shark holds it up.
    fighter(lobby, a).special, fighter(lobby, a).health = 100, 100
    lobby.arena.eat(a)
    lobby.arena.ready_special(a, True)
    lobby.tick()
    assert not fighter(lobby, a).armed and [s for s in lobby.specs if s.by == a.id][-1].special


def test_two_of_the_mauls_special_attacks_land_together(monkeypatch):
    lobby, (a, b) = lobby_of(2)
    face(a, b)
    me, other = fighter(lobby, a), fighter(lobby, b)
    monkeypatch.setattr(lobby, "special_hits", lambda weapon: [55])
    wield(lobby, a, "maul")
    lobby.arena.attack(a, b.id)
    a.swing_wait = 7
    for _ in range(5):  # However often they ask, it is two at most.
        lobby.arena.ready_special(a, True)
    assert me.armed == 2 and lobby.state_for(a)["arena"]["you"]["armed"] == 2
    was = other.health
    lobby.tick()
    blow = [s for s in lobby.specs if s.by == a.id]
    assert len(blow) == 1 and blow[0].hits == [55, 55] and blow[0].best == [True, True]
    assert was - other.health == 110 and me.special == 0 and not me.armed
    lobby.arena.ready_special(a, True)
    assert not me.armed  # Nothing left to do it with
    me.special = 60  # Enough for one
    lobby.arena.ready_special(a, True)
    lobby.arena.ready_special(a, True)
    assert me.armed == 1
    lobby.arena.ready_special(a, False)
    assert not me.armed
    # One after the other, a tick apart, works as well.
    me.special, other.health = 100, 200
    for left in (52, 4):
        lobby.arena.ready_special(a, True)
        lobby.tick()
        assert me.special == pytest.approx(left, abs=4) and not me.armed
    # Nothing else can do two.
    me.special = 100
    wield(lobby, a, "whip")
    lobby.arena.ready_special(a, True)
    lobby.arena.ready_special(a, True)
    assert me.armed == 1


def test_the_warhammers_special_attack_weakens_whoever_it_hits(monkeypatch):
    lobby, (a, b) = lobby_of(2)
    me, other = fighter(lobby, a), fighter(lobby, b)
    wield(lobby, a, "warhammer")
    monkeypatch.setattr(lobby, "special_hits", lambda weapon: [0])
    me.armed = True
    lobby.arena.strike(a, me, b)
    assert not other.weak  # It missed.
    monkeypatch.setattr(lobby, "special_hits", lambda weapon: [40])
    me.special, me.armed = 100, True
    assert lobby.arena.strike(a, me, b) == 40
    assert other.weak == arena.WEAK_LENGTH and lobby.state_for(b)["arena"]["weak"] == [b.id]
    me.special, me.armed = 100, True
    assert lobby.arena.strike(a, me, b) == 52
    a.x, a.y = 20, 11
    for p in (a, b):
        lobby.arena.stop(p)
    other.target = None
    for _ in range(arena.WEAK_LENGTH):
        lobby.tick()
    assert not other.weak and lobby.state_for(a)["arena"]["weak"] == []


def test_the_bulwark_halves_hits_but_takes_a_moment_to_put_up_or_away(monkeypatch):
    lobby, (a, b) = lobby_of(2)
    monkeypatch.setattr(lobby, "special_hits", lambda weapon: [105])
    wield(lobby, a, "voidwaker")
    wield(lobby, b, "dinhs")
    assert b.swing_wait == arena.BRACE and b.gear["shield"] is None
    me = fighter(lobby, a)
    me.armed = True
    assert lobby.arena.strike(a, me, b) == round(105 / 2)
    assert lobby.specs[-1].best == [True]  # Still their best, though it did less
    b.swing_wait = 0
    wield(lobby, b, "dinhs")
    assert not b.swing_wait  # Already in their hands
    wield(lobby, b, "whip")
    assert b.swing_wait == arena.BRACE


def test_the_bulwarks_special_attack_hits_every_foe_around():
    lobby, (a, b, c, d) = lobby_of(4)
    mine = [p for p in (a, b, c, d) if p.team == a.team and p is not a]
    foes = [p for p in (a, b, c, d) if p.team != a.team]
    face(a, foes[0])
    foes[1].x, foes[1].y = a.x, a.y
    mine[0].x, mine[0].y = a.x, a.y
    wield(lobby, a, "dinhs")
    a.swing_wait = 0
    me = fighter(lobby, a)
    me.armed = True
    lobby.arena.attack(a, foes[0].id)
    lobby.tick()
    mine_hits = [s for s in lobby.specs if s.by == a.id]
    assert {s.target for s in mine_hits} == {p.id for p in foes} and len({s.id for s in mine_hits}) == 2
    assert me.special <= 51.2 and not me.bashed
    for s in mine_hits:
        assert 200 - fighter(lobby, lobby.players[s.target]).health >= sum(s.hits)


def test_two_kills_in_one_game_earn_the_maul_and_five_games_survived_the_bulwark():
    skills = game.progress.none()
    for stat, item, needed in (("doubles", "maul", 1), ("survived", "dinhs", 5), ("warhammer", "warhammer", 1), ("zaryte", "zaryte", 1)):
        for i in range(needed):
            assert not game.progress.may_wield(skills, "weapon", item)
            game.progress.achieve(skills, stat)
        assert game.progress.may_wield(skills, "weapon", item)
    assert boss.DROPS["kbd"] == ("warhammer",) and boss.DROPS["jad"] == ("zaryte",)
