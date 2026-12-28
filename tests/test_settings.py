import dataclasses
import json
import random
import re
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import game
import progress
from events import EVENTS, PATIENCE
from game import SETTINGS, TICK_SECONDS, GameError, Lobby, ticks
from test_rules import MAP, OPEN, put, started


def waiting(count):
    lobby = Lobby("TEST", MAP)
    return lobby, [lobby.join(f"P{i}") for i in range(count)]


def test_only_the_host_changes_settings_and_only_before_the_game():
    lobby, players = waiting(4)
    with pytest.raises(GameError, match="host"):
        lobby.change_setting(players[1], "vision", 3)
    lobby.change_setting(players[0], "vision", 3)
    assert lobby.state_for(players[1])["settings"]["vision"] == 3
    lobby.start(players[0])
    lobby.change_setting(players[0], "vision", 11)
    assert lobby.settings["vision"] == 3


def test_bad_settings_are_ignored():
    lobby, (host, *_) = waiting(1)
    before = dict(lobby.settings)
    for name, value in [
        ("vision", 2), ("vision", "7"), ("vision", 7.0), ("vision", None), ("vision", [3]),
        ("killReach", True), ("killWait", -6), ("voting", 0), ("nope", 1), (None, 1), ([], 1), ({}, 1),
    ]:
        lobby.change_setting(host, name, value)
    assert lobby.settings == before


def test_settings_survive_a_rematch():
    lobby, (imp, a, b, c) = started(4)
    lobby.settings["killWait"] = 60
    lobby.leave(imp)
    lobby.play_again(a)
    assert lobby.phase == "lobby" and lobby.settings["killWait"] == 60


def test_choosing_the_first_boss_starts_the_order_again():
    lobby, (host, *_) = waiting(4)
    lobby.boss_games = 2
    lobby.change_setting(host, "firstBoss", 1)
    assert lobby.boss_games == 0 and lobby.next_boss() == "jad"


def test_numbers_can_be_anything_within_their_limits():
    lobby, (host, *_) = waiting(4)
    limits = {}
    for name, setting in SETTINGS.items():
        assert setting["default"] in game.allowed(setting)
        if "choices" in setting:
            continue
        least, most = limits[name] = setting["min"], setting["max"]
        for value in (least, least + 1, most):
            lobby.change_setting(host, name, value)
            assert lobby.settings[name] == value
        for bad in (least - 1, most + 1, 10**9, least + 0.5, str(least), True, None):
            lobby.change_setting(host, name, bad)
            assert lobby.settings[name] == most
        if name in ("killWait", "freezeTime", "freezeWait", "boss", "bellWait", "discussion", "voting"):
            # To the nearest tick
            assert all(abs(ticks(s) * TICK_SECONDS - s) <= TICK_SECONDS / 2 + 1e-9 for s in range(least, most + 1))
    assert {name: most for name, (_, most) in limits.items()} == {
        "imposters": 3, "vision": 11, "imposterVision": 11, "killReach": 3,
        "clueSteps": 8, "bounty": 90, "killWait": 60, "freezeTime": 30, "freezeWait": 60, "freezeReach": 10,
        "boss": 300, "bellWait": 120, "discussion": 120, "voting": 180, "health": 1000, "sharks": 28, "heal": 200,
    }  # fmt: skip


@pytest.mark.parametrize("imposters", [1, 2, 3])
def test_number_of_imposters(imposters):
    fewest = 2 * imposters + 2
    lobby, players = waiting(fewest - 1)
    lobby.change_setting(players[0], "imposters", imposters)
    assert lobby.state_for(players[0])["needed"] == 1
    with pytest.raises(GameError, match=f"at least {fewest}"):
        lobby.start(players[0])
    lobby.join("Last")
    lobby.start(players[0])
    assert sum(p.imposter for p in lobby.players.values()) == imposters
    next(p for p in lobby.players.values() if not p.imposter).alive = False
    lobby._check_winner()
    assert lobby.phase == "play"  # One kill is never enough


@pytest.mark.parametrize("vision", [3, 5, 6, 8, 11])
def test_vision(vision):
    lobby, (imp, a, *_) = started()
    lobby.settings["vision"] = vision
    seen = [t for t in OPEN if t in MAP.sight_from(24, 25, vision)]
    assert max(game.apart(t, (24, 25)) for t in seen) <= vision
    for tile in OPEN:
        put(a, 24, 25)
        put(imp, *tile)
        shown = {p["id"] for p in lobby.state_for(a)["players"]}
        assert (imp.id in shown) == (tile in seen)


@pytest.mark.parametrize("adventurer,imposter", [(3, 11), (11, 3), (7, 7)])
def test_each_role_has_its_own_vision(adventurer, imposter):
    lobby, (imp, a, *_) = started()
    lobby.settings.update(vision=adventurer, imposterVision=imposter)
    put(a, 24, 25)
    put(imp, 24, 25)
    for viewer, reach in ((a, adventurer), (imp, imposter)):
        assert len(lobby.state_for(viewer)["sight"]) == 2 * reach + 1
        assert lobby.sight(viewer) == MAP.sight_from(24, 25, reach)
    put(imp, 29, 25)  # Five tiles away, past the bell
    sees = lambda viewer, other: other.id in {p["id"] for p in lobby.state_for(viewer)["players"]}
    assert sees(a, imp) == (adventurer >= 5) and sees(imp, a) == (imposter >= 5)


@pytest.mark.parametrize("reach", [1, 2, 3])
def test_kill_distance(reach):
    lobby, (imp, a, *rest) = started()
    lobby.settings["killReach"] = reach
    for p in rest:
        put(p, 6, 7)
    put(imp, 24, 25)
    for tile in OPEN:
        put(a, *tile)
        steps = 0 if tile == imp.tile else len(MAP.find_path(imp.tile, tile))
        assert (lobby.kill_target(imp) is a) == (steps <= reach and tile in lobby.sight(imp))


def test_long_kills_take_the_nearest_and_never_the_unseen():
    lobby, (imp, a, b, *_) = started()
    lobby.settings.update(killReach=3, imposterVision=3)
    put(imp, 24, 25)
    put(a, 24, 28)
    put(b, 24, 26)
    assert lobby.kill_target(imp) is b
    for here in OPEN:
        put(imp, *here)
        for there in OPEN:
            if game.apart(here, there) <= 3:
                put(a, *there)
                put(b, *there)
                if lobby.kill_target(imp) in (a, b):
                    assert there in lobby.sight(imp)


def test_kill_cooldown():
    lobby, (imp, a, b, *_) = started()
    lobby.settings["bounty"] = 0  # Claiming one shortens it.
    lobby.settings["killWait"] = 6
    put(imp, 24, 25)
    put(a, 24, 25)
    lobby.kill(imp)
    assert imp.kill_wait == 10 and lobby.state_for(imp)["you"]["killWait"] == 6
    lobby._resume()
    assert imp.kill_wait == 10


@pytest.mark.parametrize("seconds,first", [(6, 6), (60, 15)])
def test_first_kill_never_waits_longer_than_fifteen_seconds(seconds, first):
    lobby, players = waiting(4)
    lobby.change_setting(players[0], "killWait", seconds)
    lobby.start(players[0])
    assert {p.kill_wait for p in players} == {ticks(first)}


@pytest.mark.parametrize("seconds", [0, 60])
def test_meeting_cooldown(seconds):
    lobby, players = waiting(4)
    lobby.change_setting(players[0], "bellWait", seconds)
    lobby.start(players[0])
    ringer = players[1]
    put(ringer, 25, 26)
    for _ in range(ticks(seconds)):
        lobby.ring_bell(ringer)
        assert lobby.phase == "play"
        lobby.tick()
    lobby.ring_bell(ringer)
    assert lobby.phase == "meeting"
    lobby._resume()
    assert lobby.bell_wait == ticks(seconds)


def test_no_votes_until_the_discussion_ends():
    lobby, (imp, a, *_) = started()
    lobby.settings.update(discussion=15, voting=30)
    lobby._call_meeting("Test")
    for _ in range(ticks(15)):
        lobby.vote(a, imp.id)
        assert not lobby.votes and not lobby.state_for(a)["voting"]
        assert lobby.can_chat(a)
        lobby.tick()
    state = lobby.state_for(a)
    assert state["voting"] and state["seconds"] == 30
    lobby.vote(a, imp.id)
    assert lobby.votes == {a.id: imp.id}
    for _ in range(ticks(30)):
        assert lobby.phase == "meeting"
        lobby.tick()
    assert lobby.phase == "result" and not imp.alive


def test_no_discussion_goes_straight_to_the_vote():
    lobby, (imp, a, *_) = started()
    lobby.settings["discussion"] = 0
    lobby._call_meeting("Test")
    assert lobby.voting and lobby.timer == ticks(45)


def test_leaving_during_the_discussion_does_not_end_the_meeting():
    lobby, (imp, a, *_) = started()
    lobby._call_meeting("Test")
    lobby.leave(a)
    assert lobby.phase == "meeting" and not lobby.voting


def test_picking_an_outfit():
    lobby, (a, b, *_) = waiting(4)
    lobby.wear(b, 14)
    assert b.outfit == 14 and lobby.state_for(a)["roster"][1]["outfit"] == 14
    with pytest.raises(GameError, match="wearing"):
        lobby.wear(a, 14)
    for bad in (-1, game.OUTFITS, "3", True, None, 2.0, []):
        lobby.wear(a, bad)
    assert a.outfit == 0
    lobby.start(a)
    lobby.wear(a, 13)
    assert a.outfit == 0


def test_outfits_stay_different_and_everyone_has_their_own_spot():
    lobby, players = waiting(10)
    lobby.wear(players[0], 12)
    lobby.leave(players[1])
    lobby.join("New")
    assert len({p.outfit for p in lobby.players.values()}) == 10
    assert len({p.tile for p in lobby.players.values()}) == 10
    lobby.start(players[0])
    assert len({p.tile for p in lobby.players.values()}) == 10


def test_the_page_has_every_outfit():
    art = (Path(__file__).parents[1] / "static" / "characters.js").read_text(encoding="utf-8")
    assert art.count("{ name: ") == game.OUTFITS > game.MAX_PLAYERS


def test_custom_outfits():
    lobby, (a, b, *_) = waiting(4)
    look = [size - 1 for size in game.LOOK_SIZES]
    lobby.wear(b, look)
    assert lobby.state_for(a)["roster"][1]["outfit"] == look
    with pytest.raises(GameError, match="wearing"):
        lobby.wear(a, list(look))
    for bad in (look[:-1], look + [0], [-1] + look[1:], game.LOOK_SIZES, [True] + look[1:], ["1"] + look[1:], [look], {}, tuple(look)):
        lobby.wear(a, bad)
    assert a.outfit == 0
    assert lobby.join("Same", list(look)).outfit == 1  # Taken, so they get a ready-made one.
    own = [0] * len(look)
    assert lobby.join("Own", own).outfit == own
    assert type(lobby.join("Bad", ["x"]).outfit) is int
    lobby.start(a)
    lobby.wear(b, own)
    assert b.outfit == look


def test_colours_can_be_anything():
    lobby, (a, b, *_) = waiting(4)
    look = [0] * 8 + ["#1a2b3c"] * 7
    lobby.wear(b, look)
    assert lobby.state_for(a)["roster"][1]["outfit"] == look
    for i, bad in [(8, "#1A2B3C"), (8, "red"), (8, "#1a2b3"), (8, "#1a2b3c\n"), (8, "#1a2b3c;"), (0, "#1a2b3c"), (14, None)]:
        lobby.wear(a, look[:i] + [bad] + look[i + 1 :])
    assert a.outfit == 0


def test_the_change_log_is_up_to_date():
    here = Path(__file__).parents[1]
    if not (here / ".git").exists():
        pytest.skip("not the repository")
    import log_changes

    listed = [text for _, text in json.loads((here / "static" / "changes.json").read_text(encoding="utf-8"))]
    assert [text for _, text in log_changes.commits() if text not in listed] == []


def test_the_page_has_every_choice_for_custom_outfits():
    art = (Path(__file__).parents[1] / "static" / "characters.js").read_text(encoding="utf-8")
    found = [len(json.loads(options)) for options in re.findall(r"\{ key: .*? options: (\[.*?\]) \}", art)]
    assert found == game.LOOK_SIZES


def test_emotes_last_until_you_move_and_only_show_to_those_who_see_you():
    lobby, (a, b, c, d) = waiting(4)
    shown = lambda viewer, p: next((q["emote"] for q in lobby.state_for(viewer)["players"] if q["id"] == p.id), "unseen")
    for bad in (None, "fly", 3, ["wave"], {}, True):
        lobby.do_emote(a, bad)
        assert shown(b, a) is None
    lobby.do_emote(a, "wave")
    lobby.tick()
    assert shown(b, a) == {"kind": "wave", "ticks": 1}
    lobby.walk(a, a.x, a.y + 1)
    lobby.tick()
    assert a.steps and shown(b, a) is None
    # It ends by itself, and stops you walking.
    lobby.walk(a, a.x, a.y - 1)
    lobby.do_emote(a, "dance")
    at = a.tile
    for _ in range(game.EMOTE_LENGTH - 1):
        lobby.tick()
    assert a.tile == at and shown(b, a)["kind"] == "dance"
    lobby.tick()
    assert shown(b, a) is None
    # Out of sight, nobody is told.
    lobby.start(a)
    a.x, a.y = next((x, y) for x in range(lobby.map.width) for y in range(lobby.map.height) if lobby.map.is_open(x, y) and not lobby.can_see(b, dataclasses.replace(a, x=x, y=y)))
    lobby.do_emote(a, "cheer")
    assert a.emote and (b.imposter or shown(b, a) == "unseen")
    # Not in the middle of something else
    a.task = object()
    lobby.do_emote(a, "cry")
    assert a.emote == "cheer" and a.task
    a.task = None
    lobby._call_meeting("Test")
    lobby.do_emote(a, "cry")
    assert a.emote is None


def test_only_a_skill_cape_has_the_cape_emote():
    lobby, (a, b, *_) = waiting(4)
    lobby.do_emote(a, "cape")
    assert not a.emote
    b.gear["cape"] = 24
    lobby.do_emote(b, "cape")
    assert b.emote == "cape"


def test_the_page_has_every_emote_and_cape():
    static = Path(__file__).parents[1] / "static"
    art = (static / "emotes.js").read_text(encoding="utf-8")
    listed = art[art.index("const EMOTES = {") : art.index("// Where the body goes")]
    assert set(re.findall(r"(\w+): \"", listed)) == game.EMOTES
    capes = re.findall(r'^  "?([\w\' ]+)"?: \{ color: .*(?:icon: "(.*?)"|badge: |pack: |rift: |lava: |quiver: )', art, re.M)
    assert all(not icon or (len(icon) == 55 and set(icon) <= set("X.|")) for _, icon in capes)
    look = re.search(r'const CAPE_NAMES = (\[.*?\])', (static / "characters.js").read_text(encoding="utf-8"))[1]
    assert json.loads(look) == ["None", *(name for name, _ in capes)]
    assert [name.lower() for name in json.loads(look)[1:]] == [*progress.SKILLS, "max cape", "fire cape", "achievement cape", "quest cape", *map(str.lower, progress.GOD_CAPES)]


def at_the_bank(lobby, p):
    put(p, *lobby.map.path_beside(lobby.map.spawns[0], lobby.map.banks[0])[-1])
    lobby.open_bank(p, True)
    assert p.at_bank


def test_capes_are_earned_by_finishing_real_tasks():
    lobby, players = waiting(4)
    a = players[0]
    a.skills[progress.SKILLS.index("farming")] = progress.TASKS_FOR_CAPE - 2
    cape = progress.SKILLS.index("farming") + 1

    def finish(p, kind):
        p.task = type("Done", (), {"finished": True, "view": lambda self: {"kind": kind}})()
        lobby._finish_task_if_done(p)

    finish(a, "herbs")  # Practice in the lobby
    assert a.skills[progress.SKILLS.index("farming")] == progress.TASKS_FOR_CAPE - 2 and not a.skilled
    lobby.start(a)
    finish(a, "herbs")
    assert a.skills[progress.SKILLS.index("farming")] == progress.TASKS_FOR_CAPE - 1 and a.skilled
    lobby._to_lobby()
    at_the_bank(lobby, a)
    with pytest.raises(GameError, match="unlocked"):
        lobby.wield(a, "cape", cape)
    lobby.phase = "play"
    for p in players:
        p.inbox.clear()
    finish(a, "herbs")
    told = lambda p: any("cape" in line["text"] for line in p.inbox)
    assert told(a) and not any(map(told, players[1:]))  # It would prove they are a skiller.
    lobby._finish("adventurers", "Test")
    assert all(map(told, players))
    lobby._to_lobby()
    at_the_bank(lobby, a)
    lobby.wield(a, "cape", cape)
    assert lobby.state_for(players[1])["roster"][0]["gear"] == {"weapon": None, "shield": None, "hat": None, "body": None, "neck": None, "gloves": None, "boots": None, "cape": cape, "title": None}


def test_the_max_cape_needs_every_skill():
    enough = progress.TASKS_FOR_CAPE
    counts = [enough] * 24 + [0] * len(progress.STATS)
    assert progress.may_wear(counts, progress.MAX_CAPE)
    assert not progress.may_wear([enough - 1] + counts[1:], progress.MAX_CAPE)
    counts[3] = enough - 1
    assert progress.add(counts, "ranged") == ("ranged", ["ranged", "max"])
    assert {progress.SKILL_OF.get(kind, kind) for kind in game.ACTIVITIES} == set(progress.SKILLS)


def test_progress_cannot_be_made_up():
    counts = [3] * len(progress.none())
    token = progress.sign(counts)
    assert progress.read(token) == counts
    text, signature = token.split(":")
    for bad in (None, 5, [], {}, "", ":", text, token[:-1], "9" + token, text.replace("3", "999") + ":" + signature, "x" * 9999, "\ud800:é"):
        assert progress.read(bad) == progress.none()
    lobby, _ = waiting(4)
    wants = {"weapon": "whip", "shield": "elysian", "hat": "rangerhat", "body": "ghostly", "neck": "fury", "gloves": "barrowsgloves", "boots": "dragonboots", "cape": 1, "title": "survivor"}
    assert lobby.join("Cheat", None, progress.read("100.100:abc"), wants).gear == progress.bare()
    everything = progress.none()
    progress.unlock_all(everything)
    assert lobby.join("Fair", None, everything, wants).gear == wants
    for bad in (None, 5, [], "x", {"weapon": 5, "shield": [], "cape": "1"}, {"weapon": "elysian", "shield": "whip", "cape": 99}, {"cape": True}, {"cape": None}):
        assert progress.allowed_gear(everything, bad) == progress.bare()
    assert progress.allowed_gear(everything, {**wants, "weapon": "bow"}) == {**wants, "weapon": None}  # No longer in the game
    both = progress.allowed_gear(everything, {**wants, "weapon": "godsword"})
    assert not (both["weapon"] and both["shield"])


def visited(kind):
    lobby, players = waiting(4)
    lobby.start(players[0])
    p = players[1]
    p.visitor, p.visitor_tile = kind(), p.tile
    return lobby, p


@pytest.mark.parametrize("kind", EVENTS)
def test_each_visitor_can_be_won_and_lost(kind):
    for seed in range(20):
        random.seed(seed)
        lobby, p = visited(kind)
        p.energy = 20
        for bad in (None, "0", -1, 99, True, [0], 1.0):
            lobby.answer_visitor(p, bad)
        assert p.visitor.won is None
        right = [i for i, _ in enumerate(p.visitor.choices) if _rightly(p.visitor, i)]
        for _ in range(3):
            lobby.answer_visitor(p, right[0])
        assert p.visitor.won is True
        for _ in range(game.LAST_WORDS + 1):
            assert p.visitor
            lobby.tick()
        assert not p.visitor
        assert p.energy == 100 and p.energised and p.stats["events"] == 1

        lobby, p = visited(kind)
        before = p.tile
        for _ in range(PATIENCE + game.LAST_WORDS + 1):
            lobby.tick()
            if not p.visitor:
                break
        assert abs(p.x - before[0]) + abs(p.y - before[1]) > 15 and p.energy < 5
        assert MAP.is_open(*p.tile)


def _rightly(visitor, i):
    answer = getattr(visitor, "offer", None) or getattr(visitor, "wants", None) or getattr(visitor, "odd", None)
    return visitor.choices[i] == (answer or ("royal frog" if "royal frog" in visitor.choices else "lamp"))


def test_a_pker_sends_everyone_alive_a_visitor():
    lobby, players = waiting(6)
    lobby.start(players[0])
    pker, a, b, dead, gone, last = players
    for p in players:
        p.imposter = p is pker
    dead.alive = False
    lobby.drop(gone)
    a.task = game.ACTIVITIES["mining"]["make"]()
    b.at_table = True
    lobby.start_sabotage(pker, "events")
    assert not any(p.visitor for p in players)  # Too soon
    lobby.sabotage_wait = 0
    lobby.start_sabotage(a, "events")
    assert not any(p.visitor for p in players)
    lobby.start_sabotage(pker, "events")
    assert [p for p in players if p.visitor] == [pker, a, b, last]
    assert a.task is None and not b.at_table and lobby.sabotage is None
    assert lobby.sabotage_wait == game.SABOTAGE_WAIT
    spot = next((x, y) for x in range(MAP.width) for y in range(MAP.height) if MAP.is_open(x, y) and lobby.stations_at(dataclasses.replace(a, x=x, y=y)))
    a.x, a.y = spot
    with pytest.raises(GameError, match="visitor"):
        lobby.open_task(a)
    lobby._call_meeting("Test")
    assert not any(p.visitor for p in players)


def test_visitors_are_picked_for_each_player():
    lobby, players = waiting(10)
    lobby.start(players[0])
    kinds = set()
    for _ in range(20):
        lobby._send_visitors()
        kinds |= {type(p.visitor) for p in players}
    assert kinds == set(EVENTS)
    assert len({type(p.visitor) for p in players}) > 1


def test_no_visitors_unless_they_are_sent():
    lobby, players = waiting(4)
    lobby.start(players[0])
    for _ in range(300):
        lobby.tick()
    assert not any(p.visitor or p.stats["events"] for p in players)


def test_only_those_who_can_see_a_visitor_are_told():
    lobby, p = visited(EVENTS[2])
    other = next(q for q in lobby.players.values() if q is not p)
    assert [v["id"] for v in lobby.state_for(p)["visitors"]] == [p.id]
    p.visitor_tile = next((x, y) for x in range(MAP.width) for y in range(MAP.height) if MAP.is_open(x, y) and not lobby.can_see(other, dataclasses.replace(p, x=x, y=y)))
    assert lobby.state_for(other)["visitors"] == [] and lobby.state_for(other)["you"]["visitor"] is None


def test_the_page_can_draw_every_visitor():
    static = Path(__file__).parents[1] / "static"
    art = (static / "visitors.js").read_text(encoding="utf-8")
    pictures = art + (static / "pictures.js").read_text(encoding="utf-8")
    for kind in EVENTS:
        for _ in range(30):
            view = kind().view()
            assert f"\n  {view['kind']}: {{" in art
            for name in view["choices"]:
                assert re.search(rf'^  "?{name}"?[(:]', pictures, re.M), name


def test_wins_as_a_pker_earn_the_fire_cape():
    lobby, (a, b, c, d) = waiting(4)
    enough, wins_at = progress.WINS_FOR_CAPE, progress.WINS
    a.skills[wins_at] = enough - 1
    for winner, wins in (("adventurers", enough - 1), ("imposters", enough)):
        assert not progress.may_wield(a.skills, "cape", progress.FIRE_CAPE)
        lobby.start(a)
        for p in (a, b, c, d):
            p.imposter = p is a
            p.inbox.clear()
        lobby._finish(winner, "Test")
        assert a.skills[wins_at] == wins and b.skills[wins_at] == 0
        lobby.play_again(a)
    assert any("Fire Cape" in line["text"] for line in d.inbox) and a.skilled
    assert progress.may_wield(a.skills, "cape", progress.FIRE_CAPE) and progress.read(progress.sign(a.skills)) == a.skills
    assert not progress.may_wear(a.skills, progress.MAX_CAPE)
    # Someone from before there was more to count keeps what they have.
    assert progress.read(progress.sign([7] * 25)) == [7] * 25 + [0] * (len(progress.STATS) - 1)


def test_only_the_host_can_turn_the_roofs_off():
    lobby = Lobby("TEST", MAP)
    host, guest = lobby.join("Host"), lobby.join("Guest")
    assert lobby.settings["roofs"] == 1
    with pytest.raises(GameError):
        lobby.change_setting(guest, "roofs", 0)
    lobby.change_setting(host, "roofs", 0)
    # One setting for everyone
    assert all(lobby.state_for(p)["settings"]["roofs"] == 0 for p in (host, guest))


def unlocked(p):
    return {key for key, item in progress.ITEMS.items() if progress.may_wield(p.skills, item["slot"], key)}


def test_kills_unlock_weapons():
    lobby, (imp, a, b, c, d) = started()
    for p, x in ((a, 24), (b, 6), (c, 7), (d, 8)):
        put(p, x, 25 if p is a else 9)
    put(imp, 25, 25)
    a.facing = (1, 0)  # Face to face
    for p in lobby.players.values():
        p.inbox.clear()
    lobby.kill(imp)
    assert unlocked(imp) == {"scimitar", "whip"} and imp.skilled
    assert any("Abyssal whip" in line["text"] for line in imp.inbox)
    assert not any("whip" in line["text"] for p in (a, b, c, d) for line in p.inbox)  # It would give them away.
    lobby.report(imp)
    assert "voidwaker" in unlocked(imp)
    assert not any("oidwaker" in line["text"] for p in (a, b, c, d) for line in p.inbox)
    lobby._finish("imposters", "Test")
    assert any("P0 has unlocked the Dragon scimitar, Abyssal whip" in line["text"] and "Voidwaker" in line["text"] for line in b.inbox)
    imp.skills[progress.WINS + 1] = 4
    assert "godsword" not in unlocked(imp)
    progress.achieve(imp.skills, "kills")
    assert "godsword" in unlocked(imp)


@pytest.mark.parametrize("victim_faces, at, killer_faces, behind", [
    ((-1, 0), (25, 25), (-1, 0), True), ((1, 0), (25, 25), (-1, 0), False), ((0, 1), (25, 25), (-1, 0), False),
    ((0, 1), (24, 25), (0, 1), True), ((0, 1), (24, 25), (1, 0), False),
])  # fmt: skip
def test_the_dagger_takes_a_kill_from_behind(victim_faces, at, killer_faces, behind):
    lobby, (imp, a, *rest) = started()
    for p in rest:
        put(p, 6, 9)
    put(a, 24, 25)
    put(imp, *at)
    a.facing, imp.facing = victim_faces, killer_faces
    lobby.kill(imp)
    assert not a.alive and ("dds" in unlocked(imp)) == behind


def test_people_face_the_way_they_walk():
    lobby, (imp, a, *_) = started()
    put(a, 24, 18)
    for to, way in (((28, 18), (1, 0)), ((24, 18), (-1, 0)), ((24, 21), (0, 1)), ((24, 18), (0, -1))):
        lobby.walk(a, *to)
        for _ in range(6):
            lobby.tick()
        assert a.tile == to and a.facing == way


def test_the_staff_takes_a_kill_in_a_teleblocked_place():
    for blocked in ("Bank", "elsewhere", None):
        lobby, (imp, a, *rest) = started()
        for p in rest:
            put(p, 6, 9)
        put(imp, 24, 18)
        put(a, 25, 18)
        assert lobby.map.room_at(25, 18) == "Bank"
        lobby.teleblock = next(d for d in lobby.map.doors if d != "Bank") if blocked == "elsewhere" else blocked
        lobby.kill(imp)
        assert not a.alive and ("staff" in unlocked(imp)) == (blocked == "Bank")


def test_shields_come_from_surviving_or_not_surviving_the_dragon():
    lobby, (imp, a, b, *_) = started()
    b.alive = False
    lobby.sabotage, lobby.sabotage_left = "dragon", 1
    lobby.tick()
    assert lobby.phase == "over" and unlocked(a) == {"antidragon"} and unlocked(b) == set()
    assert unlocked(imp) == {"defender"}
    for _ in range(2):
        lobby.phase = "play"
        lobby._finish("adventurers", "Test")
    assert unlocked(a) == {"antidragon", "defender"} and unlocked(imp) == {"defender", "elysian"} and unlocked(b) == set()


def test_gear_goes_on_at_the_bank_before_a_game():
    lobby, (a, b, *_) = waiting(4)
    progress.unlock_all(a.skills)
    put(a, 6, 9)
    lobby.open_bank(a, True)
    lobby.wield(a, "weapon", "whip")
    assert not a.at_bank and a.gear == progress.bare()
    at_the_bank(lobby, a)
    lobby.wield(a, "weapon", "whip")
    lobby.wield(a, "shield", "elysian")
    assert a.gear == {"weapon": "whip", "shield": "elysian", "hat": None, "body": None, "neck": None, "gloves": None, "boots": None, "cape": 0, "title": None}
    lobby.wield(a, "weapon", "godsword")  # Takes both hands
    assert a.gear == {"weapon": "godsword", "shield": None, "hat": None, "body": None, "neck": None, "gloves": None, "boots": None, "cape": 0, "title": None}
    lobby.wield(a, "shield", "defender")
    assert a.gear == {"weapon": None, "shield": "defender", "hat": None, "body": None, "neck": None, "gloves": None, "boots": None, "cape": 0, "title": None}
    for slot, item in (("weapon", "defender"), ("weapon", 5), ("weapon", []), ("cape", None), ("cape", "1"), ("cape", 99), ("cape", True)):
        with pytest.raises(GameError, match="unlocked"):
            lobby.wield(a, slot, item)
    for slot in ("nope", None, [], 5):
        lobby.wield(a, slot, "whip")
    lobby.wield(a, "shield", None)
    assert a.gear == progress.bare() and b.gear == progress.bare()
    lobby.walk(a, 24, 18)
    assert not lobby.state_for(a)["you"]["atBank"]
    at_the_bank(lobby, a)
    lobby.start(a)
    lobby.wield(a, "weapon", "whip")
    assert not a.at_bank and a.gear == progress.bare() and not lobby.state_for(a)["you"]["canBank"]


def test_the_page_has_art_for_everything_to_wield():
    art = (Path(__file__).parents[1] / "static" / "gear.js").read_text(encoding="utf-8")
    assert set(re.findall(r"^  (\w+): (?:\{|slayerHelm\()", art, re.M)) == set(progress.ITEMS)


def test_a_bounty_shortens_the_next_cooldown_and_only_its_pker_knows():
    lobby, (imp, *skillers) = started(6)
    lobby._resume()
    prey = next(p for p in skillers if p.id == imp.bounty)
    other = next(p for p in skillers if p is not prey)
    assert lobby.state_for(imp)["you"]["bounty"] == prey.id
    assert all(lobby.state_for(p)["you"]["bounty"] is None for p in skillers)
    imp.x, imp.y = other.x, other.y
    imp.kill_wait = 0
    lobby.kill(imp, other.id)
    assert imp.kill_wait == ticks(lobby.settings["killWait"]) and imp.bounty == prey.id
    imp.x, imp.y = prey.x, prey.y
    imp.kill_wait = 0
    lobby.settings["bounty"] = 75
    lobby.kill(imp, prey.id)
    assert imp.kill_wait == ticks(lobby.settings["killWait"]) // 4
    assert lobby.players[imp.bounty].alive and imp.bounty != prey.id


def test_a_bounty_moves_on_if_they_leave_or_are_dead_by_the_next_round():
    lobby, (imp, *_) = started(7)
    lobby._resume()
    first = imp.bounty
    lobby.leave(lobby.players[first])
    assert imp.bounty not in (None, first)
    second = lobby.players[imp.bounty]
    second.alive = False
    lobby._resume()
    assert lobby.players[imp.bounty].alive and not lobby.players[imp.bounty].imposter
    lobby.settings["bounty"] = 0
    imp.bounty = None
    lobby._resume()
    assert imp.bounty is None
