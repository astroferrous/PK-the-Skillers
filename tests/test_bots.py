import random
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import game
from bots import Claim
from game import GameError, Lobby


def with_bots(count=6, seed=1, game_map=0, start=True):
    random.seed(seed)
    lobby = Lobby("TEST", game.MAPS[game_map])
    lobby.settings["map"] = game_map
    me = lobby.join("Me")
    for _ in range(count - 1):
        lobby.add_bot(me)
    if start:
        lobby.start(me)
    return lobby, me


def bots_of(lobby):
    return [p for p in lobby.players.values() if p.bot]


def meet(lobby, me):
    """A meeting where the bots have nothing of their own to say."""
    for p in lobby.players.values():
        p.imposter = False
    lobby._call_meeting("Test")
    lobby.crew.tick()
    lobby.crew.lines.clear()


def test_only_the_host_adds_and_removes_bots():
    lobby, me = with_bots(1, start=False)
    guest = lobby.join("Guest")
    for change in (lobby.add_bot, lobby.remove_bot):
        with pytest.raises(GameError):
            change(guest)
    lobby.add_bot(me)
    assert len(bots_of(lobby)) == 1
    lobby.remove_bot(me)
    lobby.remove_bot(me)
    assert list(lobby.players.values()) == [me, guest]


def test_bots_make_room_for_people():
    lobby, me = with_bots(game.MAX_PLAYERS, start=False)
    with pytest.raises(GameError):
        lobby.add_bot(me)
    lobby.join("Guest")
    assert len(lobby.players) == game.MAX_PLAYERS and len(bots_of(lobby)) == game.MAX_PLAYERS - 2


def test_bots_neither_host_nor_stay_alone():
    lobby, me = with_bots(5)
    guest = lobby.join("Guest")
    lobby.leave(me)
    assert lobby.host == guest.id
    lobby.leave(guest)
    assert not lobby.players and lobby.phase == "lobby"


def test_bots_give_up_their_outfit():
    lobby, me = with_bots(4, start=False)
    bot = bots_of(lobby)[0]
    wanted = bot.outfit
    lobby.wear(me, wanted)
    outfits = [p.outfit for p in lobby.players.values()]
    assert me.outfit == wanted and len(set(outfits)) == 4


@pytest.mark.parametrize("seed", range(8))
def test_whole_games_with_bots_come_to_an_end(seed):
    """Someone stands about while the bots play around them."""
    lobby, me = with_bots(4 + seed % 7, seed, seed % 2)
    said = 0
    for _ in range(6000):
        lobby.tick()
        said += sum(line["name"] is not None for line in me.inbox)
        me.inbox.clear()
        if lobby.phase == "over":
            break
    assert lobby.phase == "over"
    lobby.play_again(me)
    lobby.start(me)
    for _ in range(50):
        lobby.tick()


def test_fire_cape_takes_beating_a_person():
    for guest in (False, True):
        lobby, me = with_bots(6, start=False)
        if guest:
            lobby.join("Guest")
        lobby.start(me)
        for p in lobby.players.values():
            p.imposter = p is me
        lobby._finish("imposters", "Test")
        assert me.skills[-1] == int(guest)


def test_bots_answer_where_they_were():
    lobby, me = with_bots()
    meet(lobby, me)
    bot = bots_of(lobby)[0]
    me.inbox.clear()
    lobby.chat(me, f"where were you {bot.name}?")
    for _ in range(12):
        lobby.tick()
    assert [line["name"] for line in me.inbox if line["name"]] == ["Me", bot.name]


def test_bots_weigh_up_what_people_say():
    lobby, me = with_bots()
    meet(lobby, me)
    accused, *others = bots_of(lobby)
    lobby.chat(me, f"I saw {accused.name} kill someone")
    assert all(p.bot.suspicion[accused.id] > 1 for p in others)
    assert accused.bot.suspicion[me.id] > 1
    before = others[1].bot.suspicion[others[0].id]
    lobby.chat(me, f"{others[0].name} was with me")
    assert others[1].bot.suspicion[others[0].id] < before


def test_bots_remember_who_accused_an_innocent():
    lobby, me = with_bots()
    meet(lobby, me)
    out, other = bots_of(lobby)[:2]
    lobby.crew.publish(Claim("kill", me.id, out.id))
    before = other.bot.suspicion[me.id]
    lobby.crew.verdict(out)
    assert other.bot.suspicion[me.id] > before


@pytest.mark.parametrize("text", ["?", "where", "who", "why", "\\", "(((", "where [a-z", "was", "saw kill", "mine", "é ñ", "x" * 200])
def test_no_chat_upsets_them(text):
    for phase in ("lobby", "meeting", "over"):
        lobby, me = with_bots(start=phase != "lobby")
        if phase == "meeting":
            lobby._call_meeting("Test")
        elif phase == "over":
            lobby._finish("adventurers", "Test")
        for words in (text, f"{text} {bots_of(lobby)[0].name}", f"{text} {bots_of(lobby)[0].name}?"):
            lobby.chat(me, words)
            for _ in range(10):
                lobby.tick()


def test_bots_only_catch_a_killer_they_can_see():
    lobby, me = with_bots(6)
    killer, victim, near, far, *_ = bots_of(lobby)
    for p in lobby.players.values():
        p.imposter = p is killer
        p.kill_wait = 0
    x, y = lobby.map.spawns[0]
    away = lobby.map.far_from((x, y))[0]
    for p in lobby.players.values():
        p.x, p.y = away
    for p in (killer, victim, near):
        p.x, p.y = x, y
    for p in (near, far):
        p.bot.look()
    lobby.kill(killer)
    for p in (near, far):
        p.bot.look()
    assert near.bot.witnessed == killer.id
    assert far.bot.witnessed is None and not far.bot.suspicion[killer.id]
