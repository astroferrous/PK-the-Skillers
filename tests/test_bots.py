import random
import re
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import game
import progress
from bots import NAMES, Claim, apart
from game import GameError, Lobby, ticks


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


def test_every_bot_always_looks_like_themselves():
    art = (Path(__file__).parents[1] / "static" / "characters.js").read_text(encoding="utf-8")
    assert re.findall(r"\{ bot: \"(.*?)\"", art) == NAMES
    for seed in range(5):
        lobby, me = with_bots(game.MAX_PLAYERS, seed, start=False)
        assert {p.name: p.outfit for p in bots_of(lobby)} == {n: game.OUTFITS + i for i, n in enumerate(NAMES)}
        lobby.wear(me, game.OUTFITS)  # Nobody else can look like them.
        assert me.outfit == 0


def test_choosing_which_bots():
    lobby, me = with_bots(1, start=False)
    wom, konar = NAMES.index("WOM"), NAMES.index("Konar")
    for who in (wom, konar, wom, -1, 9):  # Nobody twice, or who does not exist
        lobby.add_bot(me, who)
    assert [p.name for p in bots_of(lobby)] == ["WOM", "Konar"]
    lobby.remove_bot(me, 0)  # Not here
    lobby.remove_bot(me, wom)
    assert [p.name for p in bots_of(lobby)] == ["Konar"]


def test_people_can_have_a_bots_name():
    random.seed(1)
    lobby = Lobby("TEST", game.MAPS[0])
    me = lobby.join("hans")
    for _ in range(9):
        lobby.add_bot(me)
    assert "Hans 2" in [p.name for p in bots_of(lobby)]
    lobby.remove_bot(me)
    taken = bots_of(lobby)[0].name
    lobby.join(taken)
    names = [p.name.lower() for p in lobby.players.values()]
    assert taken.lower() in names and len(set(names)) == len(names) == 10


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


def test_beating_only_bots_earns_the_fire_cape():
    lobby, me = with_bots(6)
    for p in lobby.players.values():
        p.imposter = p is me
    lobby._finish("imposters", "Test")
    assert me.skills[progress.WINS] == 1
    assert not any(any(p.skills) for p in bots_of(lobby))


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


@pytest.mark.parametrize("partner", [False, True])
def test_the_last_pker_keeps_hunting(partner):
    """With three skillers left, and whether or not another PKer was voted out."""
    slow = 0
    for seed in range(12):
        lobby, me = with_bots(8, seed=seed)
        killer, *others = bots_of(lobby)
        for p in lobby.players.values():
            p.imposter = p is killer or (partner and p is me)
            p.alive = p is killer or p in others[:3]
        for p in (killer, *others[:3]):
            spot = random.choice([s for spots in lobby.map.stations.values() for s in spots])
            p.x, p.y = lobby.map.path_beside(lobby.map.spawns[0], spot)[-1]
        for _ in range(ticks(180)):
            lobby.tick()
            if killer.stats["kills"]:
                break
        slow += not killer.stats["kills"]
    assert slow <= 1


def test_skiller_bots_suspect_whoever_was_just_alone_with_the_victim():
    lobby, me = with_bots(8)
    bot, victim, alone, other, *_ = bots_of(lobby)
    for ago, near, looks_bad in ((10, [alone], True), (90, [alone], False), (10, [alone, other], False)):
        for p in lobby.players.values():
            p.imposter, p.alive = False, True
        bot.bot.new_game()
        lobby.tick_count = 500
        bot.bot.company[victim.id] = {p.id for p in near}, 500 - ago
        victim.alive = False
        bot.bot.look_back()
        assert (bot.bot.suspicion[alone.id] > 1) == looks_bad and not bot.bot.suspicion[me.id]
        bot.bot.suspicion.clear()
        bot.bot.look_back()  # The same death never counts twice.
        assert not any(bot.bot.suspicion.values())


def test_skiller_bots_catch_impossible_alibis():
    lobby, me = with_bots()
    spots = {}
    for kind, places in lobby.map.stations.items():
        spots.setdefault(lobby.map.room_at(*places[0]), places[0])
    here, there, *_ = sorted((r for r in spots if r), key=lambda r: -apart(spots[r], lobby.map.spawns[0]))
    here_tile, there_tile = (lobby.map.path_beside(lobby.map.spawns[0], spots[r])[-1] for r in (here, there))
    if lobby.map.room_at(*here_tile) != here or lobby.map.room_at(*there_tile) != there:
        pytest.skip("Those stations are used from outside")
    for waited, lights, caught in ((100, False, True), (10, False, False), (100, True, False)):
        meet(lobby, me)
        bot = bots_of(lobby)[0].bot
        bot.new_game()
        bot.me.x, bot.me.y = here_tile
        lobby.phase, lobby.tick_count, lobby.crew.meeting_ticks = "play", 1000, 0
        bot.last_room, bot.entered = here, 1000 - waited
        lobby.sabotage = "lights" if lights else None
        for p in lobby.players.values():
            if p is not bot.me:
                p.x, p.y = there_tile
        bot.look()
        lobby.sabotage = None
        bot.seen.clear()
        bot.check_alibi(Claim("alibi", me.id, room=here))
        assert (me.id in bot.caught) == caught
        # Seen elsewhere a moment ago, or long enough ago to have walked there
        for ago, lie in ((1, True), (300, False)):
            bot.caught.clear()
            bot.last_room = None
            bot.seen[me.id] = [[1000 - ago, there_tile, there]]
            bot.check_alibi(Claim("alibi", me.id, room=here))
            assert (me.id in bot.caught) == lie


def test_skiller_bots_ask_people_where_they_were():
    lobby, me = with_bots()
    meet(lobby, me)
    me.inbox.clear()
    for _ in range(45):
        lobby.tick()
    assert me.id in lobby.crew.questioned and any(me.name in line["text"] and "where" in line["text"].lower() for line in me.inbox)


def test_skiller_bots_guess_rather_than_lose():
    lobby, me = with_bots(8)
    players = list(lobby.players.values())
    for p in players:
        p.imposter = p is players[-1]
        p.bot and p.bot.new_game()
    bot = bots_of(lobby)[0]
    assert not lobby.crew.last_chance() and bot.bot.suspect() is None
    for p in players[3:-1]:
        p.alive = False
    lobby.crew.verdict(players[3])
    assert len(lobby._living()) == 4 and not lobby.crew.last_chance()
    players[2].alive = False
    assert lobby.crew.last_chance() and bot.bot.suspect() is not None


def test_bots_know_who_cast_ice_barrage():
    lobby, me = with_bots(5)
    for p in lobby.players.values():
        p.imposter = p is me
        p.x, p.y = 24, 18
    witness, victim, *_ = bots_of(lobby)
    victim.x = 26
    me.freeze_wait = 0
    lobby.freeze(me, victim.id)
    witness.bot.look()
    victim.bot.look()
    assert witness.bot.freezer == victim.bot.freezer == me.id
    assert witness.bot.suspect() == me.id
    lobby._call_meeting("Test")
    assert "I saw them cast ice barrage!" in str(witness.bot.opening())
