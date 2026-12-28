import asyncio
import hashlib
import hmac
import re
import sys
from pathlib import Path

import pytest
from aiohttp.test_utils import TestClient, TestServer

sys.path.insert(0, str(Path(__file__).parents[1]))
from game import MAX_ENERGY, MAX_PLAYERS, GameError, GameMap, Lobbies, Lobby
import progress
import server
from server import TAKEN_OVER, UPDATING, make_app


def small_map(*rows):
    return GameMap({"floor": ["." * len(rows[0])] * len(rows), "objects": list(rows), "spawns": [[0, 0]] * 10})


@pytest.fixture
def lobby():
    return Lobby("TEST", GameMap.load())


def test_real_map_is_well_formed_and_fully_connected():
    m = GameMap.load()
    assert len(m.objects) == m.height
    assert {len(row) for row in m.floor + m.objects} == {m.width}
    assert len(set(m.spawns)) == MAX_PLAYERS
    open_tiles = [(x, y) for y in range(m.height) for x in range(m.width) if m.is_open(x, y)]
    assert set(m.spawns) <= set(open_tiles)
    for tile in open_tiles:
        if tile != m.spawns[0]:
            assert m.find_path(m.spawns[0], tile)[-1] == tile


def test_the_collection_log_is_there_before_joining():
    async def run():
        async with TestClient(TestServer(make_app())) as client:
            log = await (await client.get("/log")).json()
            assert log["items"] == progress.ITEMS
            assert log["stats"] == progress.STATS
            assert log["tasksForCape"] == progress.TASKS_FOR_CAPE

    asyncio.run(run())


def test_diagonals_do_not_cut_corners():
    m = small_map(" # ", "   ")
    assert m.find_path((0, 0), (2, 0)) == [(0, 1), (1, 1), (2, 1), (2, 0)]
    assert small_map("  ", "  ").find_path((0, 0), (1, 1)) == [(1, 1)]


def test_blocked_goal_leads_next_to_it():
    assert small_map("    #").find_path((0, 0), (4, 0))[-1] == (3, 0)
    assert small_map("  #  ").find_path((0, 0), (4, 0))[-1] == (1, 0)


def test_walk_is_one_tile_and_run_is_two():
    lobby = Lobby("TEST", small_map(" " * 9))
    p = lobby.join("Bob")
    lobby.set_running(p, False)
    lobby.walk(p, 8, 0)
    assert (p.x, p.y) == (0, 0)  # Nothing happens until the tick.
    lobby.tick()
    assert (p.x, p.steps) == (1, [(1, 0)])
    lobby.set_running(p, True)
    lobby.tick()
    assert (p.x, p.steps) == (3, [(2, 0), (3, 0)])


def test_new_click_replaces_the_old_path():
    lobby = Lobby("TEST", small_map(" " * 9))
    p = lobby.join("Bob")
    lobby.walk(p, 8, 0)
    lobby.tick()
    lobby.walk(p, 0, 0)
    lobby.tick()
    lobby.tick()
    assert p.x == 0 and not p.steps


def test_running_out_of_energy_drops_to_a_walk():
    lobby = Lobby("TEST", small_map(" " * 9))
    p = lobby.join("Bob")
    p.energy = 1
    lobby.walk(p, 8, 0)
    lobby.tick()
    assert (p.x, p.running) == (2, False)
    lobby.set_running(p, True)
    assert not p.running
    lobby.tick()
    assert p.x == 3 and 0 < p.energy < MAX_ENERGY


@pytest.mark.parametrize("x,y", [(-1, 0), (999, 0), ("1", 1), (1.5, 1), (None, None), (True, 1)])
def test_bad_clicks_are_ignored(lobby, x, y):
    p = lobby.join("Bob")
    lobby.walk(p, x, y)
    assert p.goal is None


@pytest.mark.parametrize("name", ["", "   ", None, 5, "x" * 13, "<b>hi</b>", "bób"])
def test_bad_names(lobby, name):
    with pytest.raises(GameError):
        lobby.join(name)


def test_names_are_unique_and_lobbies_fill_up(lobby):
    lobby.join("Bob")
    with pytest.raises(GameError, match="already"):
        lobby.join(" bob ")
    for i in range(MAX_PLAYERS - 1):
        lobby.join(f"P{i}")
    assert {p.outfit for p in lobby.players.values()} == set(range(MAX_PLAYERS))
    with pytest.raises(GameError, match="full"):
        lobby.join("Late")


def test_outfit_and_name_are_free_again_after_leaving(lobby):
    a = lobby.join("A")
    lobby.join("B")
    lobby.leave(a)
    assert lobby.join("A").outfit == a.outfit


def test_codes_and_empty_lobbies():
    lobbies = Lobbies(GameMap.load())
    lobby = lobbies.create()
    assert lobbies.find(f" {lobby.code.lower()} ") is lobby
    for bad in ("nope!", "", None, 7):
        with pytest.raises(GameError):
            lobbies.find(bad)
    p = lobby.join("Bob")
    for _ in range(Lobbies.KEEP_EMPTY_TICKS * 2):
        lobbies.tick()
    lobby.leave(p)
    for _ in range(Lobbies.KEEP_EMPTY_TICKS - 1):
        lobbies.tick()
    assert lobbies.find(lobby.code)
    lobbies.tick()
    with pytest.raises(GameError):
        lobbies.find(lobby.code)


async def next_of(ws, kind, check=lambda m: True):
    async with asyncio.timeout(5):
        while True:
            message = await ws.receive_json()
            if message["type"] == kind and check(message):
                return message


def test_two_players_over_the_network():
    async def scenario():
        async with TestClient(TestServer(make_app())) as client:
            a = await client.ws_connect("/play")
            await a.send_json({"type": "walk", "x": 1, "y": 1})  # Not in a lobby yet
            await a.send_str("not json")
            await a.send_json({"type": "create", "name": "Alice"})
            welcome = await next_of(a, "welcome")

            other = await client.ws_connect("/play")
            await other.send_json({"type": "create", "name": "Carol"})
            await next_of(other, "welcome")

            b = await client.ws_connect("/play")
            await b.send_json({"type": "join", "code": "????", "name": "Bob"})
            assert "code" in (await next_of(b, "error"))["message"]
            await b.send_json({"type": "join", "code": welcome["code"], "name": "Bob"})
            await next_of(b, "welcome")

            await a.send_json({"type": "walk", "x": 23, "y": 25})
            arrived = lambda m: any(p["id"] == welcome["id"] and (p["x"], p["y"]) == (23, 25) for p in m["players"])
            seen = await next_of(b, "state", arrived)
            assert {p["name"] for p in seen["roster"]} == {"Alice", "Bob"}
            assert {p["name"] for p in (await next_of(other, "state"))["roster"]} == {"Carol"}

            # Losing connection keeps your place, and leaving gives it up.
            await a.close()
            gone = await next_of(b, "state", lambda m: any(r["away"] for r in m["roster"]))
            assert len(gone["players"]) == 2
            a = await client.ws_connect("/play")
            await a.send_json({"type": "rejoin", "code": welcome["code"], "key": "wrong"})
            assert "too long" in (await next_of(a, "error"))["message"]
            await a.send_json({"type": "rejoin", "code": welcome["code"], "key": welcome["key"]})
            assert (await next_of(a, "welcome"))["id"] == welcome["id"]
            # Coming back on another page closes the first one.
            a2 = await client.ws_connect("/play")
            await a2.send_json({"type": "rejoin", "code": welcome["code"], "key": welcome["key"]})
            await next_of(a2, "welcome")
            async with asyncio.timeout(5):
                while (last := await a.receive()).type.name == "TEXT":
                    pass
            assert last.data == TAKEN_OVER
            await next_of(b, "state", lambda m: not any(r["away"] for r in m["roster"]))
            await a2.send_json({"type": "leave"})
            await next_of(b, "state", lambda m: len(m["players"]) == 1)

    asyncio.run(scenario())


def test_limits_on_joining_chatting_and_flooding():
    async def scenario():
        async with TestClient(TestServer(make_app())) as client:
            ws = await client.ws_connect("/play")
            for _ in range(20):
                await ws.send_json({"type": "join", "code": "QQQQ", "name": "Bob"})
                assert "code" in (await next_of(ws, "error"))["message"]
            await ws.send_json({"type": "create", "name": "Bob"})
            assert "Too many" in (await next_of(ws, "error"))["message"]

            # Another visitor through the tunnel is not affected.
            ws = await client.ws_connect("/play", headers={"CF-Connecting-IP": "203.0.113.5"})
            await ws.send_json({"type": "create", "name": "Ann"})
            await next_of(ws, "welcome")
            for i in range(5):
                await ws.send_json({"type": "chat", "text": f"hi {i}"})
            assert "too fast" in (await next_of(ws, "notice"))["message"]
            for _ in range(500):
                await ws.send_json({"type": "walk", "x": 1, "y": 1})
            await next_of(ws, "state")  # Still connected and ticking

    asyncio.run(scenario())


def test_too_many_connections_from_one_address():
    async def scenario():
        async with TestClient(TestServer(make_app())) as client:
            for _ in range(20):
                await client.ws_connect("/play")
            assert (await client.get("/play")).status == 503

    asyncio.run(scenario())


def test_who_can_reach_the_server_and_whose_word_it_takes(monkeypatch):
    class Request:
        remote = "198.51.100.7"
        headers = {"CF-Connecting-IP": "203.0.113.5"}

    assert not server.ON_RENDER and server.address_of(Request) == "198.51.100.7"
    monkeypatch.setattr(server, "ON_RENDER", True)
    assert server.address_of(Request) == "203.0.113.5"


def test_everyone_is_told_when_the_server_stops():
    async def scenario():
        client = TestClient(TestServer(make_app()))
        await client.start_server()
        sockets = [await client.ws_connect("/play") for _ in range(3)]
        await sockets[0].send_json({"type": "create", "name": "A"})
        await next_of(sockets[0], "welcome")

        async def ending(ws):
            while (last := await ws.receive()).type.name == "TEXT":
                pass
            return last.data

        async with asyncio.timeout(5):
            codes, _ = await asyncio.gather(asyncio.gather(*map(ending, sockets)), client.server.close())
        assert codes == [UPDATING] * 3
        await client.close()

    asyncio.run(scenario())


def test_other_sites_cannot_connect():
    async def scenario():
        async with TestClient(TestServer(make_app())) as client:
            response = await client.get("/play", headers={"Origin": "https://example.com"})
            assert response.status == 403

    asyncio.run(scenario())


def test_the_admin_code_unlocks_every_cape(monkeypatch):
    salt = "00" * 16
    made_up = hashlib.scrypt(b"only for testing", salt=bytes.fromhex(salt), n=2**14, r=8, p=1, dklen=32).hex()
    monkeypatch.setattr(progress, "ADMIN_CODE", (salt, made_up))

    async def play():
        async with TestClient(TestServer(make_app())) as client:
            # From the menu, keeping what is already higher
            ws = await client.ws_connect("/play")
            mine = progress.sign([50] + [0] * 24)
            for bad in ("wrong", "", None, 5, ["only for testing"], "x" * 60, "\ud800"):
                await ws.send_json({"type": "unlock", "code": bad, "progress": mine})
                assert (await next_of(ws, "unlocked"))["progress"] is None
            await ws.send_json({"type": "unlock", "code": " Only For Testing ", "progress": mine})
            counts = progress.read((await next_of(ws, "unlocked"))["progress"])
            assert counts[0] == 50 and all(progress.may_wear(counts, cape) for cape in range(progress.LAST_CAPE + 1))
            assert all(progress.may_wield(counts, item["slot"], key) for key, item in progress.ITEMS.items())
            assert all(progress.may_emote(counts, kind) for kind in progress.EMOTES)
            # In a lobby, where it counts at once and for nobody else
            await ws.send_json({"type": "create", "name": "Host"})
            code = (await next_of(ws, "welcome"))["code"]
            other = await client.ws_connect("/play")
            await other.send_json({"type": "join", "name": "Guest", "code": code})
            await next_of(other, "welcome")
            await ws.send_json({"type": "unlock", "code": "only for testing"})
            assert (await next_of(ws, "unlocked"))["progress"]
            host, guest = client.server.app[server.LOBBIES].by_code[code].players.values()
            assert progress.may_wear(host.skills, progress.MAX_CAPE) and guest.skills == progress.none()
            # Guessing runs out of tries.
            for _ in range(20):
                await other.send_json({"type": "unlock", "code": "guess"})
            assert "Too many tries" in (await next_of(other, "notice"))["message"]

    asyncio.run(play())


def test_the_achievement_cape_has_a_code(monkeypatch):
    salt = "22" * 16
    monkeypatch.setattr(progress, "CAPES_CODE", (salt, hashlib.scrypt(b"two words", salt=bytes.fromhex(salt), n=2**14, r=8, p=1, dklen=32).hex()))
    counts = progress.none()
    assert not progress.may_wield(counts, "cape", progress.ACHIEVEMENT_CAPE)
    progress.unlock(counts, progress.code_unlocks("Two words"))
    assert [cape for cape in range(1, 40) if progress.may_wield(counts, "cape", cape)] == [progress.ACHIEVEMENT_CAPE]
    assert not any(progress.may_wield(counts, item["slot"], key) for key, item in progress.ITEMS.items())


@pytest.mark.parametrize("what, name, unlocks", [("claws", "CLAWS_CODE", {"claws"}), ("megas", "MEGAS_CODE", {"scythe", "shadow", "twistedbow"}), ("greataxe", "AXE_CODE", {"greataxe"})])
def test_some_weapons_have_a_code_of_their_own(monkeypatch, what, name, unlocks):
    salt = "11" * 16
    made_up = hashlib.scrypt(b"two words", salt=bytes.fromhex(salt), n=2**14, r=8, p=1, dklen=32).hex()
    monkeypatch.setattr(progress, name, (salt, made_up))

    async def play():
        async with TestClient(TestServer(make_app())) as client:
            ws = await client.ws_connect("/play")
            old = [2] + [0] * 30  # Saved before there were any codes
            for typed in ("two words", " Two   WORDS "):
                await ws.send_json({"type": "unlock", "code": typed, "progress": progress.sign(old)})
                answer = await next_of(ws, "unlocked")
                counts = progress.read(answer["progress"])
                assert answer["what"] == what and counts[0] == 2
                mine = {key for key, item in progress.ITEMS.items() if progress.may_wield(counts, item["slot"], key)}
                assert mine == unlocks and not progress.may_wear(counts, 1)
            await ws.send_json({"type": "unlock", "code": "twowords", "progress": progress.sign(old)})
            assert (await next_of(ws, "unlocked"))["progress"] is None

    asyncio.run(play())


def test_logs_from_before_the_reset_no_longer_count(monkeypatch):
    counts = [9] * len(progress.none())
    old = ".".join(map(str, counts))
    before = hmac.new(progress.KEY.encode(), old.encode(), hashlib.sha256).hexdigest()[:32]  # As it was signed then
    assert progress.read(f"{old}:{before}") == progress.none()
    now = progress.sign(counts)
    assert progress.read(now) == counts
    monkeypatch.setattr(progress, "EDITION", progress.EDITION + 1)
    assert progress.read(now) == progress.none()
    page = (Path(__file__).parents[1] / "static" / "client.js").read_text(encoding="utf-8")
    monkeypatch.undo()
    assert f'save("edition", {progress.EDITION});' in page


def test_every_panel_that_gets_placed_is_on_the_page():
    static = Path(__file__).parents[1] / "static"
    page, hud = ((static / name).read_text(encoding="utf-8") for name in ("index.html", "hud.js"))
    assert page.index("/static/client.js") < page.index("/static/hud.js")
    watched = re.search(r"for \(const id of (\[[^\]]*\])\) watchPanels", hud).group(1)
    for panel in re.findall(r'"([a-z-]+)"', watched):
        assert page.count(f'id="{panel}"') == 1


def test_the_quest_cape_takes_every_weapon_that_needs_no_code():
    assert set(progress.QUEST_WEAPONS) == {k for k, i in progress.ITEMS.items() if i["slot"] == "weapon"} - {"claws", "scythe", "shadow", "twistedbow"}
    counts, won = progress.none(), []
    needed = {}
    for key in progress.QUEST_WEAPONS:
        item = progress.ITEMS[key]
        needed[item["stat"]] = max(needed.get(item["stat"], 0), item["needed"])
    for stat, times in needed.items():
        for _ in range(times):
            assert not progress.may_wear(counts, progress.QUEST_CAPE) and "Quest Cape" not in won
            won += progress.achieve(counts, stat)
    assert progress.may_wear(counts, progress.QUEST_CAPE) and won[-1] == "Quest Cape"
    assert "Quest Cape" not in progress.achieve(counts, "kills")  # Only told once


def test_one_code_empties_your_own_log_once_you_are_sure(monkeypatch):
    salt = "33" * 16
    monkeypatch.setattr(progress, "RESET_CODE", (salt, hashlib.scrypt(b"two words", salt=bytes.fromhex(salt), n=2**14, r=8, p=1, dklen=32).hex()))

    async def play():
        async with TestClient(TestServer(make_app())) as client:
            ws = await client.ws_connect("/play")
            full = progress.none()
            progress.unlock_all(full)
            ask = {"type": "unlock", "code": "Two words", "progress": progress.sign(full)}
            for sure in (None, False, "yes", 1):
                await ws.send_json({**ask, "sure": sure})
                answer = await next_of(ws, "unlocked")
                assert answer["what"] == "reset" and answer["progress"] is None
            await ws.send_json({**ask, "sure": True})
            assert progress.read((await next_of(ws, "unlocked"))["progress"]) == progress.none()
            # In a lobby, it is theirs and nobody else's.
            await ws.send_json({"type": "create", "name": "Host"})
            code = (await next_of(ws, "welcome"))["code"]
            other = await client.ws_connect("/play")
            await other.send_json({"type": "join", "name": "Guest", "code": code})
            await next_of(other, "welcome")
            host, guest = client.server.app[server.LOBBIES].by_code[code].players.values()
            for p in (host, guest):
                progress.unlock_all(p.skills)
                p.gear = {**progress.bare(), "weapon": "whip"}
            await other.send_json({**ask, "sure": True})
            await next_of(other, "unlocked")
            assert guest.skills == progress.none() and guest.gear == progress.bare()
            assert progress.may_wear(host.skills, progress.MAX_CAPE) and host.gear["weapon"] == "whip"

    asyncio.run(play())
