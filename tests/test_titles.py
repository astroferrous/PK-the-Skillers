import hashlib
import re
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import progress
from game import MAPS, Lobby
from test_rules import put, started
from test_settings import at_the_bank, waiting


def tally(player, stat):
    return progress.count_of(player.skills, stat)


def test_each_title_takes_just_as_many_as_it_says():
    assert len(progress.TITLES) == 15
    for key, title in progress.TITLES.items():
        counts = progress.none()
        for n in range(1, title["needed"] + 1):
            assert not progress.may_wield(counts, "title", key)
            if title["stat"] == "tasks":
                progress.add(counts, progress.SKILLS[n % 24])
                won = progress.titles_won(counts, "tasks")
            else:
                won = progress.achieve(counts, title["stat"])
            assert (f'title "{title["name"]}"' in won) == (n == title["needed"])
        assert progress.may_wield(counts, "title", key)
        assert not progress.may_wield(counts, "weapon", key) and not progress.may_wield(counts, "hat", key)
        assert title["needed"] == 1 or str(title["needed"]) in title["how"]
    everything = progress.none()
    progress.unlock_all(everything)
    assert all(progress.may_wield(everything, "title", key) for key in progress.TITLES)
    for bad in (5, [], {}, "nope", "whip", True):
        assert not progress.may_wield(everything, "title", bad)


def test_three_of_them_come_with_the_codes_for_weapons():
    for what, title, weapons in (("claws", "emo", ["claws"]), ("megas", "rat", ["scythe", "shadow", "twistedbow"]), ("greataxe", "spoon", ["greataxe"])):
        counts = progress.none()
        progress.unlock(counts, what)
        assert [key for key in progress.TITLES if progress.may_wield(counts, "title", key)] == [title]
        assert [key for key in progress.ITEMS if progress.may_wield(counts, "weapon", key)] == weapons
    counts = progress.none()
    progress.achieve(counts, "barrows")  # Earning the axe is not enough.
    assert not progress.may_wield(counts, "title", "spoon")


def test_it_is_put_on_at_the_bank_for_all_to_see():
    lobby, (a, b, *_) = waiting(4)
    at_the_bank(lobby, a)
    with pytest.raises(Exception, match="unlocked"):
        lobby.wield(a, "title", "survivor")
    a.skills[progress.WINS + progress.STATS.index("survived")] = 10
    lobby.wield(a, "title", "survivor")
    assert next(p for p in lobby.state_for(b)["roster"] if p["id"] == a.id)["gear"]["title"] == "survivor"
    lobby.wield(a, "title", None)
    assert a.gear == progress.bare()


def test_everyone_picks_the_colour_of_their_own():
    lobby = Lobby("TEST", MAPS[0])
    a, b, c = lobby.join("A", title_color="#12ab9f"), lobby.join("B"), lobby.join("C", title_color="red")
    assert [p["titleColor"] for p in lobby.state_for(b)["roster"]] == ["#12ab9f", "#ff981f", "#ff981f"]
    for bad in (None, 5, [], "", "#12AB9F ", "#fff", "#12ab9f;", "url(x)", "#12ab9f\n"):
        lobby.color_title(a, bad)
        assert a.title_color == "#12ab9f"
    lobby.color_title(a, "#ffffff")
    assert a.title_color == "#ffffff"


def test_everyone_picks_the_colour_of_their_assembler():
    lobby = Lobby("TEST", MAPS[0])
    a, b = lobby.join("A", pack_color="#12ab9f"), lobby.join("B", pack_color="red")
    page = (Path(__file__).parents[1] / "static" / "characters.js").read_text(encoding="utf-8")
    usual = re.search(r'PACK_COLOR = "(#\w+)"', page)[1]
    assert [p["packColor"] for p in lobby.state_for(b)["roster"]] == ["#12ab9f", usual]
    lobby.color_pack(a, "url(x)")
    assert a.pack_color == "#12ab9f"
    lobby.color_pack(a, "#ffffff")
    assert a.pack_color == "#ffffff" and a.title_color == b.title_color


def test_everyone_picks_the_colour_of_their_crystal_armour():
    lobby = Lobby("TEST", MAPS[0])
    a, b = lobby.join("A", crystal_color="#12ab9f"), lobby.join("B", crystal_color="red")
    page = (Path(__file__).parents[1] / "static" / "characters.js").read_text(encoding="utf-8")
    usual = re.search(r'CRYSTAL_COLOR = "(#\w+)"', page)[1]
    assert [p["crystalColor"] for p in lobby.state_for(b)["roster"]] == ["#12ab9f", usual]
    lobby.color_crystal(a, "url(x)")
    assert a.crystal_color == "#12ab9f"
    lobby.color_crystal(a, "#ffffff")
    assert a.crystal_color == "#ffffff" and a.pack_color == b.pack_color


def test_the_treads_take_every_group_event_five_times():
    counts = progress.none()
    for stat in progress.SLAIN:
        assert not progress.may_wield(counts, "boots", "treads")
        won = [name for _ in range(5) for name in progress.achieve(counts, stat)]
        assert won.count("Avernic treads (max)") == (stat == progress.SLAIN[-1])
    assert progress.may_wield(counts, "boots", "treads")


def test_hunllef_earns_the_crystal_helm_and_then_the_armour():
    counts = progress.none()
    won = [progress.achieve(counts, "hunllefSlain") for _ in range(3)]
    assert "Crystal helm" in won[0] and "Crystal armour" not in won[0] + won[1] and "Crystal armour" in won[2]
    assert progress.may_wield(counts, "hat", "crystalhelm") and progress.may_wield(counts, "body", "crystalbody")


def test_right_votes_only_count_once_the_game_is_over():
    lobby, (pker, a, b, *_) = started(7)
    lobby._call_meeting("x")
    lobby._open_vote()
    lobby.vote(a, pker.id)
    lobby.vote(b, a.id)
    lobby.vote(pker, pker.id)
    # Hearing of it now would tell them what they voted for was right.
    assert not any(tally(p, "rightVotes") or p.skilled for p in (pker, a, b))
    lobby._finish("adventurers", "x")
    assert [tally(p, "rightVotes") for p in (pker, a, b)] == [0, 1, 0]


@pytest.mark.parametrize("voted", [False, True])
def test_untouchable_takes_a_win_without_a_vote(voted):
    lobby, (pker, a, *_) = started(7)
    lobby._call_meeting("x")
    lobby._open_vote()
    lobby.vote(a, pker.id if voted else None)
    lobby._finish("imposters", "x")
    assert tally(pker, "untouched") == (not voted) and tally(a, "untouched") == 0


def test_being_thrown_out_counts_for_skillers_only():
    for n in (0, 1):
        lobby, players = started(7)
        lobby._call_meeting("x")
        lobby._open_vote()
        for p in players:
            lobby.vote(p, players[n].id)
        assert tally(players[n], "framed") == 0  # Not before everyone is told
        for _ in range(60):
            lobby.tick()
        assert tally(players[n], "framed") == n


def test_bounties_bodies_and_repairs_count():
    lobby, (pker, a, b, *_) = started(7)
    lobby._resume()
    pker.bounty, pker.kill_wait = a.id, 0
    put(pker, *a.tile)
    lobby.kill(pker, a.id)
    assert tally(pker, "bounties") == 1
    put(b, *a.tile)
    lobby.report(b)
    assert tally(b, "reports") == 1
    lobby._resume()
    lobby.sabotage, lobby.sabotage_left = "lights", 50
    x, y = lobby.map.repairs["lights"][0]
    put(b, *next((x + i, y + j) for i in (-1, 0, 1) for j in (-1, 0, 1) if lobby.map.is_open(x + i, y + j)))
    lobby.repair(b)
    assert tally(b, "repairs") == 1


def test_the_page_starts_from_the_same_colour():
    page = (Path(__file__).parents[1] / "static" / "client.js").read_text(encoding="utf-8")
    first = re.search(r'TITLE_COLORS = \["(#\w+)"', page)[1]
    assert Lobby("TEST", MAPS[0]).join("A").title_color == first


def test_the_gods_each_want_something_else_for_their_capes():
    saradomin, guthix, zamorak, *_ = range(progress.QUEST_CAPE + 1, progress.LAST_CAPE + 1)
    counts, won = progress.none(), []
    for _ in range(5):
        won += progress.achieve(counts, "rightVotes")
    assert [progress.may_wear(counts, c) for c in (saradomin, guthix, zamorak)] == [True, False, False] and won == ["Imbued Saradomin cape"]
    for n in range(1, 13):
        won = progress.achieve(counts, "kills")
        assert ("Imbued Guthix cape" in won) == (n == 3) and ("Imbued Zamorak cape" in won) == (n == 10)
        assert progress.may_wear(counts, guthix) == (n >= 3) and progress.may_wear(counts, zamorak) == (n >= 10)
    # The other way round, the votes are what Guthix still wants.
    counts = progress.none()
    told = [progress.achieve(counts, stat) for stat in ["kills"] * 5 + ["rightVotes"] * 3]
    assert "Imbued Guthix cape" in told[-1] and not any("Imbued Guthix cape" in won for won in told[:-1])
    everything = progress.none()
    progress.unlock_all(everything)
    assert all(progress.may_wield(everything, "cape", cape) for cape in range(progress.LAST_CAPE + 1))
    assert not progress.may_wield(everything, "cape", progress.LAST_CAPE + 1)
    page = (Path(__file__).parents[1] / "static" / "characters.js").read_text(encoding="utf-8")
    assert ", ".join(f'"{name}"' for name in progress.GOD_CAPES) + "];" in page  # In the same order, after the rest


def test_fixing_five_sabotages_earns_the_helm_of_neitiznot():
    counts = progress.none()
    won = [progress.achieve(counts, "repairs") for _ in range(10)]
    assert won == [[]] * 4 + [["Helm of Neitiznot"]] + [[]] * 4 + [['title "the Handyman"']]
    assert progress.may_wield(counts, "hat", "neitiznot") and not progress.may_wield(counts, "body", "neitiznot")


def test_one_code_unlocks_a_mask_and_the_mind_goblin(monkeypatch):
    salt = "33" * 16
    monkeypatch.setattr(progress, "GOBLIN_CODE", (salt, hashlib.scrypt(b"two words", salt=bytes.fromhex(salt), n=2**14, r=8, p=1, dklen=32).hex()))
    counts = progress.none()
    what = progress.code_unlocks("Two  WORDS")
    progress.unlock(counts, what)
    assert what == "goblin"
    assert [key for key in progress.TITLES if progress.may_wield(counts, "title", key)] == ["mindgoblin"]
    assert [key for key, item in progress.ITEMS.items() if progress.may_wield(counts, item["slot"], key)] == ["goblin"]
    assert not any(progress.may_wear(counts, cape) for cape in range(1, progress.LAST_CAPE + 1))


def test_ten_wins_as_a_pker_earn_the_dragon_boots():
    counts = progress.none()
    for n in range(1, 12):
        won = progress.achieve(counts, "wins")
        assert ("Dragon boots" in won) == (n == 10) and progress.may_wield(counts, "boots", "dragonboots") == (n >= 10)
    assert not progress.may_wield(counts, "hat", "dragonboots") and not progress.may_wield(counts, "boots", "rangerboots")
    worn = {**progress.bare(), "weapon": "godsword", "boots": "dragonboots"}
    assert progress.wield({**worn, "boots": None}, "boots", "dragonboots") == worn  # Whatever is in their hands


@pytest.mark.parametrize("winner", ["adventurers", "imposters"])
def test_winning_in_the_wilderness_earns_black_dhide_for_that_side(winner):
    for m in MAPS[:2]:
        lobby = Lobby("TEST", m)
        players = [lobby.join(f"P{i}") for i in range(6)]
        lobby.start(players[0])
        lobby._resume()
        won = [p for p in players if p.imposter == (winner == "imposters")]
        won[0].alive = False  # It still counts.
        lobby._finish(winner, "x")
        have = [p for p in players if progress.may_wield(p.skills, "body", "blackdhide")]
        assert have == (won if m is MAPS[1] else [])
        assert all(any("d'hide armour" in line["text"] for line in p.inbox) for p in have)


def test_five_wins_as_a_skiller_earn_the_glory_and_five_jads_the_fury():
    lobby, (pker, a, *_) = started(6)
    for n in range(1, 6):
        lobby._finish("imposters", "x")
        lobby._finish("adventurers", "x")
        assert progress.may_wield(a.skills, "neck", "glory") == (n == 5)
    assert tally(a, "skillerWins") == 5 and tally(pker, "skillerWins") == 0
    counts = progress.none()
    for n in range(1, 6):
        assert ("Amulet of fury" in progress.achieve(counts, "jadSlain")) == (n == 5)
    assert progress.may_wield(counts, "neck", "fury") and not progress.may_wield(counts, "neck", "glory")


@pytest.mark.parametrize("task, skill, item", [("woodcutting", "woodcutting", "dragonaxe"), ("fishing", "fishing", "harpoon"), ("attack", "attack", "fang")])
def test_five_tasks_of_a_skill_earn_its_dragon_tool(task, skill, item):
    counts = progress.none()
    for n in range(1, 8):
        assert progress.add(counts, task)[0] == skill
        assert progress.won_by_task(counts, skill) == ([progress.ITEMS[item]["name"]] if n == 5 else [])
        assert progress.may_wield(counts, "weapon", item) == (n >= 5)
    # If it is the last weapon they were missing, the Quest Cape comes with it.
    progress.unlock_all(counts)
    at = progress.index_of(skill)
    counts[at] = 4
    assert not progress.may_wear(counts, progress.QUEST_CAPE)
    progress.add(counts, task)
    assert progress.won_by_task(counts, skill)[-1] == "Quest Cape"


def test_five_ranged_tasks_earn_avas_assembler():
    cape = progress.QUEST_CAPE + 1 + list(progress.GOD_CAPES).index("Ava's assembler")
    counts = progress.none()
    for n in range(1, 8):
        assert progress.add(counts, "ranged") == ("ranged", ["ranged"] if n == 3 else [])
        assert progress.won_by_task(counts, "ranged") == (["Ava's assembler"] if n == 5 else [])
        assert progress.may_wield(counts, "cape", cape) == (n >= 5)
    assert progress.wield(progress.bare(), "cape", cape)["cape"] == cape


def test_five_kills_at_night_earn_the_void_cape():
    cape = progress.QUEST_CAPE + 1 + list(progress.GOD_CAPES).index("Void cape")
    counts = progress.none()
    for _ in range(9):
        progress.achieve(counts, "kills")
    assert not progress.may_wear(counts, cape)  # By day they don't count.
    for n in range(1, 8):
        assert ("Void cape" in progress.achieve(counts, "nightKills")) == (n == 5)
        assert progress.may_wield(counts, "cape", cape) == (n >= 5)


@pytest.mark.parametrize("name, stat", [("Infernal cape", "jadSlain"), ("Dizana's quiver", "arenaWins")])
def test_the_infernal_cape_and_the_quiver_take_fifteen(name, stat):
    cape = progress.QUEST_CAPE + 1 + list(progress.GOD_CAPES).index(name)
    counts = progress.none()
    for n in range(1, 18):
        assert (name in progress.achieve(counts, stat)) == (n == 15)
        assert progress.may_wield(counts, "cape", cape) == (n >= 15)


@pytest.mark.parametrize("weather, runs, behind", [(None, False, True), ("night", False, True), (None, True, True), (None, True, False)])
def test_the_bows_take_a_kill_at_night_and_one_who_runs_away(weather, runs, behind):
    lobby, (pker, a, *_) = started(6)
    put(pker, 18, 18)
    put(a, 19, 18)
    a.facing = (1, 0) if behind else (-1, 0)
    a.running, a.steps = runs, [(18, 18), (19, 18)] if runs else []
    lobby.weather.kind = weather
    pker.kill_wait = 0
    lobby.kill(pker, a.id)
    assert not a.alive
    assert progress.may_wield(pker.skills, "weapon", "darkbow") == (weather == "night")
    assert progress.may_wield(pker.skills, "weapon", "shortbow") == (runs and behind)


def test_more_wins_in_the_wilderness_earn_the_elder_chaos_hood_and_robes():
    counts = progress.none()
    for n in range(1, 6):
        progress.achieve(counts, "wildyWins")
        assert progress.may_wield(counts, "body", "blackdhide")
        assert progress.may_wield(counts, "hat", "elderhood") == (n >= 3)
        assert progress.may_wield(counts, "body", "elderrobes") == (n >= 5)


def test_arena_wins_earn_void_and_tasks_earn_its_helms():
    counts = progress.none()
    won = [progress.achieve(counts, "arenaWins") for _ in range(3)]
    assert won == [["Void knight gloves"], [], ["Void knight robes"]]
    assert progress.may_wield(counts, "gloves", "voidgloves") and progress.may_wield(counts, "body", "voidrobes")
    for skill, helm, name in (("attack", "voidmelee", "Void melee helm"), ("ranged", "voidranger", "Void ranger helm"), ("magic", "voidmage", "Void mage helm")):
        for n in range(1, 11):
            assert not progress.may_wield(counts, "hat", helm)
            progress.add(counts, skill)
            assert (name in progress.won_by_task(counts, skill)) == (n == 10)
        assert progress.may_wield(counts, "hat", helm)


def test_freezing_ten_skillers_earns_mystic_robes(monkeypatch):
    lobby, (pker, a, *_) = started(6)
    lobby.settings["freezeTime"] = 9
    put(pker, 18, 18)
    put(a, 20, 18)
    for splashes in (True, *[False] * 10):
        assert not progress.may_wield(pker.skills, "body", "mystic")
        monkeypatch.setattr("game.random.random", lambda: 0 if splashes else 0.99)
        pker.freeze_used, pker.freeze_wait, a.frozen = False, 0, 0
        lobby.freeze(pker, a.id)
    assert tally(pker, "frozen") == 10 and progress.may_wield(pker.skills, "body", "mystic")
    assert any("Mystic robes! Put them on" in line["text"] for line in pker.inbox)


def test_the_collection_log_can_be_sorted_from_easy_to_hard():
    efforts = progress.efforts()
    assert set(efforts["items"]) == set(progress.ITEMS) and set(efforts["titles"]) == set(progress.TITLES)
    assert len(efforts["capes"]) == progress.LAST_CAPE
    # What only a code gives comes last, and nothing else does.
    codes = {key for key, one in {**progress.ITEMS, **progress.TITLES}.items() if "secret code" in one["how"]}
    assert {key for kind in ("items", "titles") for key, n in efforts[kind].items() if n >= progress.ONLY_CODE} == codes
    # More of the same is never easier.
    for one in progress.ITEMS.values():
        for other in progress.ITEMS.values():
            if one["stat"] == other["stat"] and one["needed"] < other["needed"] and "also" not in one:
                assert progress.effort(one) < progress.effort(other)


@pytest.mark.parametrize("key, slot, stat, needed", [("santahat", "hat", "skillerWins", 10), ("hweenmask", "hat", "ghostTasks", 5), ("cracker", "weapon", "clues", 3)])
def test_the_holiday_items(key, slot, stat, needed):
    counts = progress.none()
    for n in range(1, needed + 1):
        assert (progress.ITEMS[key]["name"] in progress.achieve(counts, stat)) == (n == needed)
        assert progress.may_wield(counts, slot, key) == (n == needed)
