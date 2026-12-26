import dataclasses
import json
import random
import re
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import game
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
        ("vision", 4), ("vision", "7"), ("vision", 7.0), ("vision", None), ("vision", [3]),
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


def test_times_are_whole_ticks_and_defaults_are_choices():
    for name, setting in SETTINGS.items():
        assert setting["default"] in setting["choices"]
        if name in ("killWait", "bellWait", "discussion", "voting"):
            assert all(ticks(s) * TICK_SECONDS == pytest.approx(s) for s in setting["choices"])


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


@pytest.mark.parametrize("vision", SETTINGS["vision"]["choices"])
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
    plain = [0] * len(game.LOOK_SIZES)
    lobby.do_emote(a, "cape")
    lobby.wear(b, plain)
    lobby.do_emote(b, "cape")
    assert not a.emote and not b.emote
    lobby.wear(b, plain[:-1] + [24])
    lobby.do_emote(b, "cape")
    assert b.emote == "cape"
    lobby.wear(b, plain)
    assert b.emote is None


def test_the_page_has_every_emote_and_cape():
    static = Path(__file__).parents[1] / "static"
    art = (static / "emotes.js").read_text(encoding="utf-8")
    listed = art[art.index("const EMOTES = {") : art.index("// Where the body goes")]
    assert set(re.findall(r"(\w+): \"", listed)) == game.EMOTES
    capes = re.findall(r'^  (\w+): \{ color: .*icon: "(.*?)"', art, re.M)
    assert all(len(icon) == 55 and set(icon) <= set("X.|") for _, icon in capes)
    look = re.search(r'key: "cape".*?(\[.*?\])', (static / "characters.js").read_text(encoding="utf-8"))[1]
    assert json.loads(look) == ["None", *(name for name, _ in capes)]
