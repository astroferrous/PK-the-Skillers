"""Web server: serves the page and carries messages between players and lobbies.

Run with: python server.py
It only listens on this computer, unless it is running on Render.
"""

import argparse
import asyncio
import json
import os
import time
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit

from aiohttp import WSMsgType, web

import progress
from game import SETTINGS, TICK_SECONDS, GameError, GameMap, Lobbies

STATIC = Path(__file__).with_name("static")
LOBBIES = web.AppKey("lobbies", Lobbies)
CLIENTS = web.AppKey("clients", set)
TRIES = web.AppKey("tries", dict)

ON_RENDER = os.environ.get("RENDER") == "true"  # Render, our host, sets this itself.
TAKEN_OVER = 4001  # Tells a page that its player has moved to another one
UPDATING = 4002  # Tells a page that the server is stopping, usually for a new version
MAX_CONNECTIONS = 500
MAX_CONNECTIONS_EACH = 20  # Per address, so one household can still play together


class Allowance:
    """Allows a burst of actions, then a steady rate."""

    def __init__(self, burst, per_second):
        self.burst = self.left = burst
        self.per_second = per_second
        self.checked = time.monotonic()

    def refill(self):
        now = time.monotonic()
        self.left = min(self.burst, self.left + (now - self.checked) * self.per_second)
        self.checked = now
        return self.left

    def use(self):
        if self.refill() < 1:
            return False
        self.left -= 1
        return True


def address_of(request):
    # Cloudflare names the real visitor in a header. It is in front of everything
    # on Render, and its Tunnel connects from this computer. Anyone else could
    # fake that header, so ignore it.
    if ON_RENDER or request.remote in ("127.0.0.1", "::1"):
        return request.headers.get("CF-Connecting-IP", request.remote)
    return request.remote


def may_try(app, address):
    """Limits creating and joining, which also stops guessing at codes."""
    tries = app[TRIES]
    if len(tries) > 1000:
        for key in [k for k, a in tries.items() if a.refill() >= a.burst]:
            del tries[key]
    return tries.setdefault(address, Allowance(burst=20, per_second=1 / 3)).use()


def place(game_map):
    """What the page needs to know about a map. It never changes."""
    return {"map": game_map.data, "buildings": [] if game_map.barrows else game_map.buildings, "doors": game_map.doors}


class Client:
    def __init__(self, ws, address):
        self.ws = ws
        self.address = address
        self.messages = Allowance(burst=30, per_second=10)
        self.chats = Allowance(burst=4, per_second=0.5)
        self.lobby = None
        self.player = None
        self.ready = False  # True once the welcome has been sent
        self.map = None  # The one their page has
        self.sending = None
        self.closing = None

    def send_state(self):
        # Skip a tick for a slow connection rather than hold up everyone else.
        if self.sending is None or self.sending.done():
            state = self.lobby.state_for(self.player)
            state["chat"], self.player.inbox = self.player.inbox, []
            if self.map is not self.lobby.map:
                self.map = self.lobby.map
                state["place"] = place(self.map)
            if self.player.skilled:
                state["progress"], self.player.skilled = progress.sign(self.player.skills), False
            self.sending = asyncio.create_task(self._send(state))

    async def _send(self, message):
        try:
            await self.ws.send_json(message)
        except ConnectionError:
            pass  # The socket handler cleans up.


async def unlock(client, app, message):
    """A code that unlocks something, from the menu or in a lobby."""
    if not may_try(app, client.address):
        raise GameError("Too many tries. Wait a moment.")
    what = await asyncio.to_thread(progress.code_unlocks, message.get("code"))
    token = None
    if what == "reset":
        if message.get("sure") is True:
            token = progress.sign(progress.none())
            if client.player:
                client.player.skills = progress.none()
                if not (client.lobby.arena and client.lobby.phase == "play"):  # Weapons are lent to everyone there.
                    client.player.gear = progress.bare()
                else:
                    client.player.gear = {**client.player.gear, "title": None}
                    client.lobby.arena.fighters[client.player.id].gear = progress.bare()  # What they get back afterwards
    elif what:
        counts = client.player.skills if client.player else progress.read(message.get("progress"))
        progress.unlock(counts, what)
        token = progress.sign(counts)
    await client.ws.send_json({"type": "unlocked", "progress": token, "what": what})


async def handle(client, app, message):
    lobbies = app[LOBBIES]
    kind = message.get("type")
    if kind == "unlock":
        await unlock(client, app, message)
        return
    if client.player is None:
        if kind in ("create", "join", "rejoin") and not may_try(app, client.address):
            raise GameError("Too many tries. Wait a moment.")
        if kind == "create":
            lobby = lobbies.create()
            try:
                player = lobby.join(message.get("name"), message.get("outfit"), progress.read(message.get("progress")), message.get("gear"), message.get("titleColor"), message.get("packColor"), message.get("crystalColor"))
            except GameError:
                del lobbies.by_code[lobby.code]
                raise
        elif kind == "join":
            lobby = lobbies.find(message.get("code"))
            player = lobby.join(message.get("name"), message.get("outfit"), progress.read(message.get("progress")), message.get("gear"), message.get("titleColor"), message.get("packColor"), message.get("crystalColor"))
        elif kind == "rejoin":
            lobby = lobbies.find(message.get("code"))
            player = lobby.come_back(message.get("key"))
            # Their old connection may not have noticed yet that it is dead.
            for old in app[CLIENTS]:
                if old.player is player:
                    old.lobby = old.player = None
                    old.ready = False
                    old.closing = asyncio.create_task(old.ws.close(code=TAKEN_OVER))
        else:
            return
        # Set before sending, so a connection lost right now still leaves the lobby.
        client.lobby, client.player, client.map = lobby, player, lobby.map
        await client.ws.send_json(
            {
                "type": "welcome",
                "code": lobby.code,
                "id": player.id,
                "key": player.key,  # For coming back after losing connection
                "tickMs": int(TICK_SECONDS * 1000),
                "place": place(lobby.map),
                "settings": SETTINGS,
                "progress": progress.sign(player.skills),
                **LOG,
                "state": lobby.state_for(player),
            }
        )
        client.ready = client.player is player
        return
    lobby, player = client.lobby, client.player
    if kind == "walk":
        lobby.walk(player, message.get("x"), message.get("y"))
    elif kind == "do":
        lobby.go_and_do(player, message.get("action"), message.get("x"), message.get("y"))
    elif kind == "follow":
        lobby.follow(player, message.get("id"))
    elif kind == "spec":
        lobby.spec(player, message.get("id"))
    elif kind == "emote":
        lobby.do_emote(player, message.get("kind"))
    elif kind == "run":
        lobby.set_running(player, message.get("on"))
    elif kind == "setting":
        lobby.change_setting(player, message.get("name"), message.get("value"))
    elif kind == "wear":
        lobby.wear(player, message.get("outfit"))
    elif kind == "titleColor":
        lobby.color_title(player, message.get("color"))
    elif kind == "packColor":
        lobby.color_pack(player, message.get("color"))
    elif kind == "crystalColor":
        lobby.color_crystal(player, message.get("color"))
    elif kind == "bot":
        who = message.get("who")
        if who is None or type(who) is int:
            (lobby.add_bot if message.get("add") is True else lobby.remove_bot)(player, who)
    elif kind == "practise":
        lobby.practise(player, message.get("boss"))
    elif kind == "start":
        lobby.start(player)
    elif kind == "again":
        lobby.play_again(player)
    elif kind == "kill":
        chosen = message.get("id")
        lobby.kill(player, chosen if type(chosen) is int else None)
    elif kind == "freeze":
        chosen = message.get("id")
        lobby.freeze(player, chosen if type(chosen) is int else None)
    elif kind == "pray":
        lobby.pray(player, message.get("prayer"))
    elif kind == "attack":
        lobby.attack(player)
    elif kind == "sabotage":
        lobby.start_sabotage(player, message.get("kind"), message.get("place"))
    elif kind == "table":
        lobby.look_at_table(player, message.get("on") is True)
    elif kind == "orb":
        lobby.look_into_orb(player, message.get("on") is True)
    elif kind == "bank":
        lobby.open_bank(player, message.get("on") is True)
    elif kind == "wield":
        lobby.wield(player, message.get("slot"), message.get("item"))
    elif kind == "team":
        lobby.pick_team(player, message.get("id"), message.get("team"))
    elif kind == "loadout":
        lobby.pick_loadout(player, message.get("weapons"))
    elif kind in ("fight", "swap", "special", "eat"):
        if lobby.arena and lobby.phase == "play":
            if kind == "fight":
                lobby.arena.attack(player, message.get("id"))
            elif kind == "swap":
                lobby.arena.swap(player, message.get("item"))
            elif kind == "special":
                lobby.arena.ready_special(player, message.get("on"))
            else:
                lobby.arena.eat(player)
    elif kind == "leave":
        client.lobby = client.player = None
        client.ready = False
        lobby.leave(player)
    elif kind == "repair":
        lobby.repair(player)
    elif kind == "trapdoor":
        lobby.use_trapdoor(player)
    elif kind == "report":
        lobby.report(player)
    elif kind == "pool":
        lobby.use_pool(player)
    elif kind == "bell":
        lobby.ring_bell(player)
    elif kind == "task":
        lobby.open_task(player)
    elif kind == "stop":
        lobby.close_task(player)
    elif kind == "pick":
        lobby.click_task(player, message.get("choice"))
    elif kind == "visitor":
        lobby.answer_visitor(player, message.get("choice"))
    elif kind == "door":
        lobby.answer_door(player, message.get("choice"))
    elif kind == "dig":
        lobby.dig(player)
    elif kind == "vote":
        lobby.vote(player, message.get("id"))
    elif kind == "chat":
        if not client.chats.use():
            raise GameError("You are chatting too fast.")
        lobby.chat(player, message.get("text"))


async def play(request):
    origin = request.headers.get("Origin")
    if origin and urlsplit(origin).netloc != request.host:
        raise web.HTTPForbidden(text="Wrong origin")
    address = address_of(request)
    clients = request.app[CLIENTS]
    if len(clients) >= MAX_CONNECTIONS or Counter(c.address for c in clients)[address] >= MAX_CONNECTIONS_EACH:
        raise web.HTTPServiceUnavailable(text="Too many connections")
    ws = web.WebSocketResponse(heartbeat=20, max_msg_size=1024)
    await ws.prepare(request)
    client = Client(ws, address)
    clients.add(client)
    try:
        async for raw in ws:
            if raw.type != WSMsgType.TEXT:
                break
            if not client.messages.use():
                continue  # Far faster than anyone can click
            try:
                message = json.loads(raw.data)
            except (ValueError, RecursionError):
                continue
            if not isinstance(message, dict):
                continue
            try:
                await handle(client, request.app, message)
            except GameError as error:
                # "error" means you did not get in. "notice" is just news.
                kind = "notice" if client.ready else "error"
                await ws.send_json({"type": kind, "message": str(error)})
    finally:
        clients.discard(client)
        if client.player:
            client.lobby.drop(client.player)
    return ws


async def run_ticks(app):
    loop = asyncio.get_running_loop()
    next_tick = loop.time()
    while True:
        # Counting from the last due time keeps the pace from drifting.
        next_tick = max(next_tick + TICK_SECONDS, loop.time())
        await asyncio.sleep(next_tick - loop.time())
        app[LOBBIES].tick()
        for client in app[CLIENTS]:
            if client.ready:
                client.send_state()


async def ticking(app):
    task = asyncio.create_task(run_ticks(app))
    yield
    task.cancel()


async def say_goodbye(app):
    # Render has the new version running before it stops this one.
    await asyncio.gather(*(client.ws.close(code=UPDATING) for client in list(app[CLIENTS])), return_exceptions=True)


# What there is to earn, for the Collection Log
LOG = {
    "progressKept": progress.KEPT,
    "tasksForCape": progress.TASKS_FOR_CAPE,
    "winsForCape": progress.WINS_FOR_CAPE,
    "questWeapons": progress.QUEST_WEAPONS,
    "items": progress.ITEMS,
    "titles": progress.TITLES,
    "godCapes": progress.GOD_CAPES,
    "stats": progress.STATS,
    "efforts": progress.efforts(),
    "emotes": progress.EMOTES,
}


async def log(request):
    return web.json_response(LOG, headers={"Cache-Control": "no-cache"})


async def index(request):
    return web.FileResponse(STATIC / "index.html")


async def always_check_for_updates(request, response):
    response.headers["Cache-Control"] = "no-cache"


def make_app():
    app = web.Application()
    app[LOBBIES] = Lobbies(GameMap.load())
    app[CLIENTS] = set()
    app[TRIES] = {}
    app.cleanup_ctx.append(ticking)
    app.on_shutdown.append(say_goodbye)
    app.on_response_prepare.append(always_check_for_updates)
    app.router.add_get("/", index)
    app.router.add_get("/play", play)
    app.router.add_get("/log", log)
    app.router.add_static("/static", STATIC)
    return app


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=int(os.environ["PORT"]) if ON_RENDER else 8780)
    web.run_app(
        make_app(),
        host="0.0.0.0" if ON_RENDER else "127.0.0.1",
        port=parser.parse_args().port,
        shutdown_timeout=5,  # Lobbies end when it stops, so do not wait for them.
    )
