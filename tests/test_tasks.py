import random
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
from game import Lobby, apart
from tasks import (
    ACTIVITIES,
    PARTS_EACH,
    TASK_OF,
    TASKS,
    MULTI,
    SIMPLE,
    Agility,
    Attack,
    Construction,
    Cooking,
    Crafting,
    Defence,
    Firemaking,
    Fishing,
    Fletching,
    Herbs,
    Hitpoints,
    Hunter,
    Magic,
    Mining,
    Potion,
    Prayer,
    Ranged,
    Runecraft,
    Sailing,
    Slayer,
    Smithing,
    Strength,
    Thieving,
    Woodcutting,
    deal_lists,
)
from test_rules import MAP, OPEN, put
from test_rules import started as started_with_random_lists

BESIDE = {"cooking": (6, 5), "mining": (36, 5), "prayer": (23, 4), "fishing": (6, 29), "agility": (36, 27)}
BESIDE |= {"woodcutting": (7, 16), "firemaking": (13, 32), "smithing": (42, 17), "herbs": (21, 31), "potion": (13, 22)}
BESIDE |= {"attack": (52, 17), "strength": (33, 20), "defence": (58, 17), "hitpoints": (48, 41), "ranged": (59, 27)}
BESIDE |= {"magic": (51, 5), "runecraft": (58, 7), "construction": (12, 38), "thieving": (40, 40), "crafting": (31, 41)}
BESIDE |= {"fletching": (51, 28), "slayer": (56, 41), "hunter": (22, 41), "sailing": (10, 42)}


def started(count=5, tasks=("prayer", "supper", "sword")):
    """A game where everyone has the same list, to keep these tests simple."""
    lobby, players = started_with_random_lists(count)
    for p in players:
        p.tasks = list(tasks)
    return lobby, players


memory = {}  # What a player would have noticed so far, for tasks that need it


def all_right(view):
    """Whether the window is showing off something just finished."""
    return {
        "potion": lambda: view["added"] == len(view["recipe"]),
        "magic": lambda: view["cast"] == view["cost"],
        "crafting": lambda: view["sewn"] == view["pattern"],
        "fletching": lambda: len(view["used"]) == len(view["lengths"]),
    }.get(view["kind"], lambda: False)()


def choose(view):
    """Plays a task using only what the player's window shows."""
    if all_right(view):
        return None  # About to change
    if view["kind"] in NEW:
        return NEW[view["kind"]](view)
    if view["kind"] == "cooking":
        return view["fish"].index("cooked") if "cooked" in view["fish"] else None
    if view["kind"] == "mining":
        return view["ore"]
    if view["kind"] == "fishing":
        return None if view["using"] else Fishing.FISH[view["fish"]]
    if view["kind"] == "agility":
        return None if view["stone"] == "sunk" else "jump"
    if view["kind"] == "woodcutting":
        return None if view["tree"] == "ent" else "chop"
    if view["kind"] == "firemaking":
        return None if view["busy"] else Firemaking.CURES[view["problem"]]
    if view["kind"] == "smithing":
        return "hammer" if view["heat"] >= view["hot"] else "heat"
    if view["kind"] == "herbs":
        return view["plants"].index(view["wanted"])
    if view["kind"] == "potion":
        return view["recipe"][view["added"]]
    return view["attack"]


def play_defence(view):
    if view["watching"]:
        if view["blocked"] or memory.get("over", True):
            memory.update(moves=[], over=False)
        if view["move"]:
            memory["moves"].append(view["move"])
        return None
    memory["over"] = True
    return memory["moves"][view["blocked"]]


def play_runecraft(view):
    known = memory.setdefault("stones", {})
    known |= {i: s for i, s in enumerate(view["stones"]) if s}
    down = [i for i, s in enumerate(view["stones"]) if s is None]
    up = [i for i, s in enumerate(view["stones"]) if s and view["stones"].count(s) == 1]
    if len(up) == 2:
        return None
    if up:
        return next((i for i in down if known.get(i) == view["stones"][up[0]]), None) or next(
            i for i in down if i not in known or known[i] == view["stones"][up[0]]
        )
    pairs = [i for i in down for j in down if i != j and known.get(i) and known.get(i) == known.get(j)]
    return pairs[0] if pairs else next(i for i in down if i not in known)


def play_thieving(view):
    tried = memory.setdefault("tried", {})
    before = memory.get("before")
    if before and view["bad"] > before[2]:
        tried.setdefault(before[0], set()).add(before[1])
    known = memory.setdefault("known", {})
    known |= dict(enumerate(view["set"]))
    pin = view["done"]
    way = known.get(pin) or next(w for w in Thieving.WAYS if w not in tried.get(pin, ()))
    memory["before"] = (pin, way, view["bad"])
    return way


def play_hunter(view):
    if view["stage"] == "look":
        memory.update(at=view["at"], swaps=0)
    elif view["stage"] == "swap" and view["swaps"] != memory["swaps"]:
        a, b = view["swap"]
        memory.update(at={a: b, b: a}.get(memory["at"], memory["at"]), swaps=view["swaps"])
    return memory["at"] if view["stage"] == "pick" else None


def play_hitpoints(view):
    foods, missing = view["foods"], view["missing"]
    return next(
        f for f, heals in foods.items() if heals == missing or any(heals + other == missing for other in foods.values())
    )


def play_sailing(view):
    row = next((r for r in view["sea"] if r), None)
    gap = next(lane for lane in range(view["lanes"]) if lane not in row)
    return "left" if gap < view["lane"] else "right" if gap > view["lane"] else None


NEW = {
    "attack": lambda v: v["open"],
    "strength": lambda v: "smash" if v["power"] == v["full"] else None,
    "defence": play_defence,
    "hitpoints": play_hitpoints,
    "ranged": lambda v: None if v["landed"] is not None else v["target"] - v["wind"],
    "magic": lambda v: next(rune for rune, n in v["cost"].items() if v["cast"][rune] < n),
    "runecraft": play_runecraft,
    "construction": lambda v: v["planks"].index(v["hole"]),
    "thieving": play_thieving,
    "crafting": lambda v: next(c for c in v["pattern"] if c not in v["sewn"]),
    "fletching": lambda v: v["lengths"].index(min(n for i, n in enumerate(v["lengths"]) if i not in v["used"])),
    "slayer": lambda v: None if v["using"] else Slayer.MONSTERS[v["monster"]],
    "hunter": play_hunter,
    "sailing": play_sailing,
}


def do_task(lobby, player, kind):
    memory.clear()
    lobby.settings["events"] = 0  # No visitors, who would hold them up
    put(player, *BESIDE[kind])
    lobby.open_task(player)
    assert player.task and player.task.view()["kind"] == kind
    before = player.parts_done.total()
    for used in range(100):
        if player.parts_done.total() > before:
            if player.task:  # Showing the last pick
                lobby.tick()
            assert player.task is None
            return used
        lobby.click_task(player, choose(player.task.view()))
        lobby.tick()
    raise AssertionError("never finished")


@pytest.mark.parametrize("kind", ACTIVITIES)
def test_each_task_takes_a_sensible_time(kind):
    for seed in range(100):
        random.seed(seed)
        lobby, (imp, a, *_) = started(tasks=[TASK_OF[kind]])
        a.parts_done[TASK_OF[kind]] = TASKS[TASK_OF[kind]].index(kind)
        assert (4 if kind == "thieving" else 5) <= do_task(lobby, a, kind) <= 33  # 3 to 20 seconds, unless very lucky


def test_every_station_can_be_used_and_not_through_walls():
    lobby, (imp, a, *_) = started(tasks=TASKS)
    for kind, spots in MAP.stations.items():
        a.parts_done.clear()
        a.parts_done[TASK_OF[kind]] = TASKS[TASK_OF[kind]].index(kind)
        assert spots
        for spot in spots:
            beside = [t for t in OPEN if apart(t, spot) == 1]
            assert beside and all(MAP.find_path((23, 25), t)[-1] == t for t in beside)
            for tile in beside:
                put(a, *tile)
                assert lobby.station_at(a) == kind
    put(a, 20, 20)
    assert lobby.station_at(a) is None


def test_cooking_too_early_or_too_late_does_not_count():
    random.seed(1)
    task = Cooking()
    first = min(range(3), key=lambda i: task.fish[i]["left"])
    task.click(first)
    assert task.view()["fish"] == ["raw"] * 3
    seen = []
    for _ in range(30):
        task.tick()
        look = task.view()["fish"][first]
        if not seen or seen[-1] != look:
            seen.append(look)
        if look == "burnt":
            task.click(first)
            assert task.view()["fish"][first] == "burnt"
    assert seen[:5] == ["raw", "cooked", "burnt", "raw", "cooked"]
    assert not task.finished


def test_mining_counts_one_ore_a_tick_and_only_the_right_rock():
    task = Mining()
    task.click((task.ore + 1) % 9)
    assert task.mined == 0
    ore = task.ore
    task.click(ore)
    task.click(ore)
    assert task.mined == 1 and task.view()["ore"] is None
    task.click(None)
    assert task.mined == 1
    task.tick()
    assert task.ore is not None and task.ore != ore


def test_prayer_only_counts_the_right_one():
    task = Prayer()
    task.click(next(s for s in Prayer.STYLES if s != task.attack))
    for _ in range(Prayer.WARNING):
        task.tick()
    assert (task.blocked, task.last) == (0, "hit")
    task.click(task.attack)
    for _ in range(Prayer.WARNING):
        task.tick()
    assert (task.blocked, task.last) == (1, "blocked")
    assert task.attack != task.praying


@pytest.mark.parametrize("make", [t["make"] for t in ACTIVITIES.values()])
def test_bad_picks_are_ignored(make):
    task = make()
    before = task.view()
    for bad in (None, -1, 99, 1.5, "x", True, [0], {}):
        task.click(bad)
    assert task.view() == before


def test_parts_have_to_be_done_in_order_and_only_once():
    lobby, (imp, a, *_) = started()
    put(a, *BESIDE["cooking"])
    lobby.open_task(a)
    assert a.task is None  # Nothing to cook yet
    do_task(lobby, a, "fishing")
    assert lobby.station_at(a) is None  # Enough fish
    do_task(lobby, a, "cooking")
    assert lobby.station_at(a) is None
    supper = next(t for t in lobby.state_for(a)["you"]["tasks"] if t["task"] == "supper")
    assert supper == {"task": "supper", "done": 2, "parts": ["fishing", "cooking"]}


def test_imposters_get_a_list_but_cannot_do_tasks():
    lobby, (imp, a, *_) = started()
    put(imp, *BESIDE["prayer"])
    lobby.open_task(imp)
    assert imp.task is None
    assert lobby.state_for(imp)["you"]["tasks"] == lobby.state_for(a)["you"]["tasks"]


def test_walking_dying_and_meetings_close_the_task():
    lobby, (imp, a, *_) = started()
    put(a, *BESIDE["fishing"])
    lobby.open_task(a)
    lobby.walk(a, 7, 28)
    assert a.task is None
    put(a, *BESIDE["fishing"])
    a.goal = None
    lobby.open_task(a)
    lobby._call_meeting("Test")
    assert a.task is None
    lobby._resume()
    imp.kill_wait = 0
    put(a, *BESIDE["fishing"])
    put(imp, 6, 28)
    lobby.open_task(a)
    lobby.kill(imp)
    assert not a.alive and a.task is None
    do_task(lobby, a, "fishing")  # Ghosts still help


def finish_all(lobby, player):
    while lobby.phase == "play":
        left = [part for task in player.tasks if (part := lobby.next_part(player, task))]
        if not left:
            break
        do_task(lobby, player, random.choice(left))


@pytest.mark.parametrize("count", range(4, 11))
def test_everyone_gets_a_different_list_of_the_same_length(count):
    for seed in range(30):
        random.seed(seed)
        lobby, players = started_with_random_lists(count)
        assert len({frozenset(p.tasks) for p in players}) == count
        assert all(sum(len(TASKS[t]) for t in p.tasks) == PARTS_EACH for p in players)
        for p in players:  # And each is only shown their own
            assert [t["task"] for t in lobby.state_for(p)["you"]["tasks"]] == p.tasks


def test_every_kind_of_task_gets_used_about_equally():
    random.seed(1)
    seen = {task: 0 for task in TASKS}
    for _ in range(500):
        for tasks in deal_lists(4):
            for task in tasks:
                seen[task] += 1
    for group in (SIMPLE, MULTI):  # A list has one of the first and two of the second
        assert min(seen[t] for t in group) > 0.85 * max(seen[t] for t in group)


def test_there_is_a_task_for_every_skill():
    skills = "attack strength defence hitpoints ranged prayer magic runecraft construction agility herblore thieving"
    skills += " crafting fletching slayer hunter mining smithing fishing cooking firemaking woodcutting farming sailing"
    other_names = {"herbs": "farming", "potion": "herblore"}
    assert sorted(other_names.get(kind, kind) for kind in ACTIVITIES) == sorted(skills.split())
    assert sorted(part for parts in TASKS.values() for part in parts) == sorted(ACTIVITIES)


def test_six_players_get_every_task_between_them():
    for seed in range(20):
        random.seed(seed)
        assert {task for tasks in deal_lists(6) for task in tasks} == set(TASKS)


def test_tasks_not_on_your_list_cannot_be_done():
    lobby, (imp, a, *_) = started(tasks=["agility", "supper", "sword"])
    put(a, *BESIDE["prayer"])
    lobby.open_task(a)
    assert a.task is None and lobby.station_at(a) is None


def test_fishing_needs_the_right_tool():
    random.seed(1)
    task = Fishing()
    fish, right = task.fish, Fishing.FISH[task.fish]
    assert task.view()["right"] is None  # No hints before picking
    task.click(next(t for t in Fishing.TOOLS if t != right))
    task.click(right)  # Too late to change
    assert task.view()["right"] == right
    for _ in range(Fishing.TAKES):
        assert task.fish == fish
        task.tick()
    assert task.caught == 0 and task.using is None
    task.click(Fishing.FISH[task.fish])
    for _ in range(Fishing.TAKES):
        task.tick()
    assert task.caught == 1


def test_agility_needs_the_stone_above_water():
    task = Agility()
    while task.stone == "sunk":
        task.tick()
    task.click("jump")
    task.click("jump")  # One a tick
    assert (task.jumped, task.last, task.stone) == (1, "jumped", "sunk")
    task.tick()
    task.stone, task.left = "sunk", 2
    task.click("jump")
    assert (task.jumped, task.last) == (0, "fell")
    task.tick()
    task.stone, task.left = "sinking", 1
    task.click("jump")
    assert task.jumped == 1


@pytest.mark.parametrize("lists", ["same", "random"])
def test_finishing_every_task_wins(lists):
    lobby, players = started() if lists == "same" else started_with_random_lists()
    for i, p in enumerate(players[1:], 1):
        assert lobby.phase == "play"
        finish_all(lobby, p)
        assert lobby.task_progress() == (i * PARTS_EACH, 4 * PARTS_EACH)
    assert (lobby.phase, lobby.winner) == ("over", "adventurers")
    assert "task" in lobby.win_reason


def test_leavers_take_their_tasks_with_them():
    lobby, (imp, a, b, c, d) = started()
    for p in (a, b, c):
        finish_all(lobby, p)
    c.inbox = []
    lobby.leave(d)
    assert "was not a PKer" in c.inbox[-1]["text"]
    assert lobby.winner == "adventurers"


def test_new_game_starts_with_no_tasks_done():
    lobby, players = started()
    finish_all(lobby, players[1])
    lobby.leave(players[0])
    lobby.play_again(players[1])
    lobby.start(players[1])
    assert lobby.task_progress()[0] == 0


def do_for_fun(lobby, player, kind):
    memory.clear()
    put(player, *BESIDE[kind])
    lobby.open_task(player)
    assert lobby.state_for(player)["you"]["task"]["kind"] == kind
    player.inbox = []
    for _ in range(100):
        if player.task is None:
            break
        lobby.click_task(player, choose(player.task.view()))
        lobby.tick()
    assert "for fun" in player.inbox[-1]["text"]


@pytest.mark.parametrize("kind", ACTIVITIES)
def test_tasks_in_the_lobby_are_for_fun_and_never_run_out(kind):
    lobby = Lobby("TEST", MAP)
    players = [lobby.join(f"P{i}") for i in range(4)]
    for _ in range(3):
        do_for_fun(lobby, players[1], kind)
    lobby.open_task(players[1])
    lobby.start(players[0])  # Starting the game closes it, and nothing counts
    assert players[1].task is None and lobby.phase == "play"
    assert lobby.task_progress() == (0, 3 * PARTS_EACH)


def test_tasks_are_for_fun_again_after_a_game():
    lobby, players = started()
    finish_all(lobby, players[1])
    lobby.leave(players[0])
    assert lobby.phase == "over" and lobby.station_at(players[1]) is None
    lobby.play_again(players[1])
    for kind in ACTIVITIES:
        do_for_fun(lobby, players[1], kind)
        do_for_fun(lobby, players[1], kind)
    assert lobby.phase == "lobby"


def test_chopping_while_the_ent_is_awake_costs_two():
    task = Woodcutting()
    task.chopped = 3
    task.tree = "ent"
    task.click("chop")
    task.click("chop")  # One a tick
    assert (task.chopped, task.last) == (1, "broke")
    task.tick()
    task.tree = "stirring"
    task.click("chop")
    assert (task.chopped, task.last) == (2, "chopped")


def test_the_brazier_needs_the_right_cure():
    task = Firemaking()
    problem = task.problem
    wrong = next(c for p, c in Firemaking.CURES.items() if p != problem)
    task.click(wrong)
    task.click(Firemaking.CURES[problem])  # Too soon after a mistake
    assert (task.done, task.last) == (0, "wrong")
    for _ in range(3):
        task.tick()
    assert task.problem == problem
    task.click(Firemaking.CURES[problem])
    assert task.done == 1


def test_smithing_needs_heat_but_not_too_much():
    task = Smithing()

    def do(choice):
        task.click(choice)
        task.tick()

    do("hammer")
    assert (task.hits, task.last) == (0, "cold")
    for choice in ("heat", "heat", "hammer"):
        do(choice)
    assert (task.hits, task.heat) == (1, 3)
    do("heat")
    do("heat")
    assert (task.hits, task.heat, task.last) == (0, 3, "melted")


def test_only_the_wanted_herb_counts():
    task = Herbs()
    assert task.plants.count(task.wanted) == 1
    task.click(next(i for i, p in enumerate(task.plants) if p != task.wanted))
    assert (task.picked, task.last) == (0, "wrong")
    task.tick()
    task.click(task.plants.index(task.wanted))
    assert task.picked == 1


def test_potions_need_the_right_order():
    task = Potion()
    assert set(task.recipe) <= set(task.shelf) and len(set(task.shelf)) == 6
    task.click(task.recipe[0])
    task.tick()
    task.click(task.recipe[2])
    assert (task.added, task.last) == (0, "spoiled")
    for step in task.recipe:
        task.tick()
        task.click(step)
    assert (task.made, task.last, task.added) == (1, "made", 3)
    task.tick()
    task.click(task.recipe[0])  # Still showing the finished one
    assert (task.made, task.last, task.added) == (1, "made", 3)
    task.tick()
    assert task.added == 0


@pytest.mark.parametrize("make", [Potion, Magic, Crafting, Fletching])
def test_the_last_right_pick_is_seen_and_counts_at_once(make):
    lobby, players = started()
    player = players[1]
    kind = make().view()["kind"]
    for walks_off in (False, True):
        player.parts_done.clear()
        player.task = make()
        while not player.parts_done.total():
            pick = choose(player.task.view())
            if pick is None:
                lobby.tick()
            else:
                lobby.click_task(player, pick)
                if kind == "potion" and not player.parts_done.total():
                    lobby.tick()
        assert all_right(player.task.view())
        if walks_off:
            lobby.walk(player, *player.tile)
            assert player.task is None
        else:
            lobby.tick()
            assert all_right(lobby.state_for(player)["you"]["task"])
            lobby.tick()
            assert player.task is None
        lobby.tick()
        assert player.parts_done.total() == 1


def test_striking_the_guard_does_nothing():
    task = Attack()
    task.click(next(p for p in Attack.PLACES if p != task.open))
    task.click(task.open)  # One strike a tick
    assert (task.done, task.last) == (0, "wrong")
    task.tick()
    task.click(task.open)
    assert task.done == 1


def test_only_full_power_moves_the_boulder():
    task = Strength()
    task.tick()
    task.click("smash")
    assert (task.done, task.last, task.power) == (0, "wrong", 1)
    while task.power < Strength.FULL:
        task.tick()
    task.click("smash")
    assert task.done == 1


def test_defence_shows_the_moves_once_and_again_after_a_mistake():
    task = Defence()
    seen = []
    while task.watching:
        task.click(task.moves[0])  # Too soon
        seen.append(task.view()["move"])
        task.tick()
    assert [m for m in seen if m] == task.moves and task.good == 0
    assert task.view()["move"] is None
    task.click(next(s for s in Defence.SIDES if s != task.moves[0]))
    assert task.bad == 1 and task.watching


def test_there_is_time_to_get_ready_before_every_round_of_blows():
    task = Defence()
    for length in Defence.LENGTHS:
        waited, blows = 0, []
        while task.watching:
            view = task.view()
            if view["blow"] == 0:
                assert view["move"] is None
                waited += 1
            elif view["move"]:
                blows.append(view["blow"])
            task.tick()
        assert waited == Defence.READY and blows == list(range(1, length + 1))
        for move in list(task.moves):
            task.click(move)


def test_patients_need_exactly_the_right_amount():
    task = Hitpoints()
    task.start = task.missing = 15
    task.click("shark")
    assert (task.missing, task.last, task.done) == (15, "wrong", 0)
    task.click("lobster")
    task.click("shrimps")
    assert (task.last, task.done) == ("right", 1)


def test_the_wind_moves_the_arrow():
    task = Ranged()
    task.target, task.wind = 3, 2
    task.click(3)
    assert (task.landed, task.last) == (5, "wrong")
    task.tick()
    task.tick()
    assert (task.target, task.landed) == (3, None)
    task.click(1)
    task.tick()
    task.tick()
    assert task.done == 1


def test_spells_take_the_exact_runes():
    task = Magic()
    task.spell, task.cast = "High alchemy", {"fire": 0, "nature": 0}
    for rune in ("fire", "nature", "nature"):
        task.click(rune)
    assert (task.last, task.cast) == ("wrong", {"fire": 0, "nature": 0})
    for rune in ["fire"] * 5 + ["nature"]:
        task.click(rune)
    assert task.done == 1


def test_stones_turn_back_unless_they_match():
    task = Runecraft()
    task.stones = ["air", "water", "air", "water", "earth", "fire", "earth", "fire"]
    assert task.view()["stones"] == [None] * 8
    task.click(0)
    task.click(1)
    task.click(2)  # Two at a time
    assert task.view()["stones"][:3] == ["air", "water", None]
    task.tick()
    task.tick()
    assert task.view()["stones"] == [None] * 8
    task.click(0)
    task.click(2)
    assert task.done == 1 and task.view()["stones"][:3] == ["air", None, "air"]
    task.click(1)
    assert task.view()["found"] == [0, 2]  # Only these are green


def test_only_one_plank_fits():
    for seed in range(50):
        random.seed(seed)
        task = Construction()
        assert task.planks.count(task.hole) == 1 and len(set(task.planks)) == 4
    task.click(next(i for i, p in enumerate(task.planks) if p != task.hole))
    task.click(task.planks.index(task.hole))  # Too soon after a mistake
    assert (task.done, task.last) == (0, "wrong")


def test_a_wrong_turn_drops_every_pin_and_the_answer_stays_secret():
    task = Thieving()
    task.pins = ["left", "up", "right", "up"]
    for way in ("left", "up"):
        task.click(way)
        task.tick()
    assert task.done == 2 and "right" not in task.view()["set"]
    task.click("left")
    assert (task.done, task.view()["set"]) == (0, [])


def test_stitches_go_only_on_the_pattern():
    task = Crafting()
    task.click(next(c for c in range(9) if c not in task.pattern))
    assert task.last == "wrong" and not task.sewn
    for cell in list(task.pattern):
        task.click(cell)
    assert task.done == 1 and task.sewn == task.pattern
    task.tick()
    task.tick()
    assert not task.sewn


def test_arrows_go_from_shortest_to_longest():
    task = Fletching()
    order = sorted(range(5), key=lambda i: task.lengths[i])
    task.click(order[0])
    task.click(order[2])
    assert (task.used, task.last) == ([], "wrong")
    for i in order:
        task.click(i)
    assert task.done == 1


def test_slayer_monsters_need_their_own_item():
    task = Slayer()
    task.monster = "gargoyle"
    assert task.view()["right"] is None
    task.click("earmuffs")
    assert task.view()["right"] == "rock hammer"
    for _ in range(4):
        task.tick()
    assert task.done == 0 and task.monster != "gargoyle"


def test_the_chinchompa_is_hidden_while_the_bushes_move():
    task = Hunter()
    hidden = 0
    for _ in range(20):
        view = task.view()
        assert (view["at"] is None) == (view["stage"] in ("swap", "pick"))
        hidden += view["at"] is None
        task.tick()
    assert task.stage == "pick" and hidden
    task.click((task.at + 1) % 3)
    assert task.last == "wrong" and task.view()["at"] == task.at


def test_rocks_can_always_be_steered_round():
    for seed in range(100):
        random.seed(seed)
        task = Sailing()
        while not task.finished:
            task.click(play_sailing(task.view()))
            task.tick()
        assert task.bad == 0
    task = Sailing()
    task.done, task.sea[0] = 2, [task.lane]
    task.tick()
    assert (task.done, task.last) == (1, "wrong")


def test_every_activity_has_a_place_of_its_own():
    places = {}
    for kind, spots in MAP.stations.items():
        for x, y in spots:
            away = lambda r: max(r["left"] - x, x - r["right"], 0) + max(r["top"] - y, y - r["bottom"], 0)
            places.setdefault(min(MAP.data["rooms"], key=away)["name"], set()).add(kind)
    assert len(places) == len(ACTIVITIES) and all(len(kinds) == 1 for kinds in places.values())
