# PK the Skillers

A multiplayer hidden-role game in an old-school tick-based fantasy world. Play it at https://pk.astroferrous.dev. If nobody has played for a while, it takes about a minute to start up.

## Run it

```
pip install -r requirements.txt
python server.py
```

Open http://localhost:8780, enter a name and create a lobby. To add players, send them the invite link, which ends in `?lobby=CODE`, or open more tabs and join with the code. The server only listens on this computer.

It also runs on Render, as set out in `render.yaml`. There it listens to everyone, on the port Render gives it. Pushing to `main` restarts it, which closes every lobby and tells the players so, unless only the tests or this file changed.

## How it plays

- Up to 10 players join a lobby with a four-letter code. The host can start with 4 or more, and change the settings below first. Normally there is one PKer up to 6 players, and two from 7.
- The host can add bots in the lobby, to play alone or fill up a small game. There are nine, who look like their namesakes in Old School RuneScape: Hans, Aubury, Zaff, Oziach, Duradel, Nieve, WOM, Romeo and Konar. The host can add any of them, or choose who. They make room for people who join, and take either side like anyone else. `bots.py` runs them, without any outside service: they remember what their character saw, tell it in meetings, ask people where they were, catch those who can't have been there, weigh up what others say and vote. PKer bots lie. They understand simple chat: "where were you Hans", "who do you suspect", "why", "skip", "I was in the mine", "I saw Hans kill Bob", "Hans is sus", "Hans was with me".
- Three energy pools stand around each map. Finishing a task, or one part of it, lets you use any of them once (C) for full run energy. PKers get a go every 40 seconds instead, so that using one proves nothing. Everyone also has full energy after a meeting, and ghosts never tire.
- A PKer with several skillers in reach, even on one tile, sees them all and picks who to kill (click a name, or X for the next). The names of people on one tile are stacked so that everyone can read them.
- The magic ball in the bank (T) shows who is alive, as it happens, but not where they are. Anyone who died this round is in red, and those everyone already knows about are grey. You can't move while you look, or you stop looking.
- The plate at the top (above the place name on a phone) says who you are and what to do next. Your tasks and clue scroll are on the left, and a PKer's buttons are together at the bottom. `arrange()` in `static/hud.js` measures every panel and places them so that none cover each other.
- Emotes (G) play out for everyone who can see you, until you move. Each skill cape has an emote of its own. Using all 3 energy pools in one game unlocks one more, where you open a white Monster, drink it in one go and crush the can against your forehead.
- Finishing 3 tasks of a skill earns its cape, and all 24 earn the Max Cape. Winning a game as a PKer earns the Fire Cape. The Achievement Cape takes a secret code. The imbued Saradomin cape takes voting for a PKer 5 times as a skiller, Zamorak's 10 kills, and Guthix's 3 of each. The Pete Kayer cape takes 10 wins in the PvP arena, whether or not you are still standing at the end. Ava's assembler takes 5 ranged tasks, and each player picks its colour under Customise while wearing it. The Void cape takes killing 5 skillers in games at night. The Infernal cape takes helping to beat Jad 15 times, and Dizana's quiver 15 wins in the PvP arena. Within each kind, the Collection Log goes from easy to hard, by the guesses in `EFFORT` in `progress.py`. The Quest Cape takes every weapon but the four that only come from a code.
- Weapons and shields are unlocked too. They are only for looks:
  - Dragon dagger: kill a skiller from behind. Dragon scimitar and abyssal whip: kill a skiller. Armadyl godsword: kill 5.
  - Ancient staff: kill a skiller in a teleblocked place. Voidwaker: report your own kill.
  - Anti-dragon shield: get burned by Elvarg as a skiller. Dragon defender: be alive when a game ends. Elysian spirit shield: do that 3 times.
  - Granite maul: kill 2 skillers in one game. Dinh's bulwark: be alive when a game ends, 5 times.
  - Dragon warhammer and Zaryte crossbow: 1 in 10 each, from two of the group events, for everyone who fought in them.
  - The gear of the six Barrows brothers, by how many times you have beaten each one, in the race or the game with PKers: his helm for 1, his armour for 3 and his weapon for 5. Dharok's greataxe also comes from being alive when a Barrows game with PKers ends, or a secret code.
  - Ranger hat, 3rd age pickaxe, ranger boots and wizard boots: finish clue scrolls. Each is in 1 casket out of 50.
  - Toxic blowpipe and trident of the swamp: 1 in 10 each from one of the group events, for everyone who fought in it.
  - Bow of Faerdhinen: 1 in 10 from another, for everyone who fought in it and lived.
  - Crystal helm: help to beat Hunllef once. Crystal armour: 3 times. Each player picks the colour of theirs with the wheel under Customise while wearing it. Hitting it once is enough, and practice doesn't count.
  - Slayer helmet: help to beat each of the four group events. Black, molten, toxic and crystal slayer helmets: help to beat one of them 10 times each. Hitting it once is enough, and practice doesn't count.
  - Bandos armour: help to beat all four of them 5 times each.
  - Helm of Neitiznot: help to fix 5 sabotages.
  - Amulet of glory: win 5 games as a skiller. Amulet of fury: help to beat the second group event 5 times. Barrows gloves: win a Barrows race.
  - Black d'hide armour: win a game in the Wilderness, as a skiller or a PKer.
  - Dragon boots: win 10 games as a PKer. Avernic treads (max): help to beat each of the four group events 5 times.
  - Dragon axe: finish 5 woodcutting tasks. Dragon harpoon: finish 5 fishing tasks. Osmumten's fang: finish 5 attack tasks.
  - Dark bow: kill a skiller in a game at night. Magic shortbow: kill a skiller who is running away from you. Both have a special attack that shoots two arrows.
  - Void knight gloves: win a game in the PvP arena. Void knight robes: win 3. Void melee, ranger and mage helms: finish 10 attack, ranged or magic tasks.
  - Elder chaos hood: win 3 games in the Wilderness, on either side. Elder chaos druid robes: win 5.
  - Mystic robes: freeze 10 skillers.
  - Ghostly robes: finish 10 tasks as a ghost.
  - Dragon claws: enter a secret code in the Collection Log. Scythe of vitur, Tumeken's shadow and twisted bow: enter another. Goblin mask: enter a third.
  - Santa hat: win 10 games as a skiller. Red halloween mask: finish 5 tasks as a ghost. Christmas cracker, held as a weapon: finish 3 clue scrolls.
- In the lobby, everyone puts on what they have unlocked at the bank booths (T): one weapon, one shield, one hat, one set of robes, one amulet, one pair of gloves, one pair of boots and one cape. The godsword, greataxe, maul, bulwark, claws, scythe, shadow, twisted bow, Bow of Faerdhinen, dark bow, magic shortbow and blowpipe take both hands, so they rule out a shield.
- Titles go after your name for everyone to see, one at a time, and are put on at the bank too. Four take a secret code, and there are eleven others, such as the Skiller for 25 tasks and the Survivor for surviving 10 games. The Collection Log has the rest and how far along you are, and `TITLES` in `progress.py` sets what they take. Each player picks the colour of their own under Customise.
- A combat dummy stands by every bank, to try weapons out on in the lobby. Click it to keep hitting it as hard as in the arena, from 6 tiles away with a staff or bow. Right-click it for a special attack (or T while hitting it), which always hits as hard as it can.
- All of that counts in games with bots. `progress.py` sets how many of each it takes. Tasks done in the lobby don't count. Each browser keeps its own progress, signed with `PROGRESS_KEY` so that it can't be made up. Changing that key wipes everyone's progress, and so does raising `EDITION` in `progress.py`. An admin code, typed in in the Collection Log, unlocks everything, and another code empties the log of whoever types it in. Only hashes of the codes are kept, in `progress.py`.
- Everything runs on 0.6 second ticks: one tile walking, two running, with run energy. Click the ground or the minimap to move. Click a tree, anvil, body or anything else you can use to walk over and use it. Right-click for more, such as Follow. Scroll to zoom. You stop following anyone you lose sight of. Two people who follow each other dance round and round, as in the real thing.
- Living players cannot see far, or through walls. Inside a building they can see all of it, unless the lights are out.
- Buildings have roofs, and the one you are in loses its roof. The host can turn roofs off for the whole lobby, which makes it easier for everyone. The front wall and doorways always stay in view.
- Weather: the host can choose fog, rain or night, which then lasts the whole game, meetings aside. Each shortens everyone's vision, whatever their role: fog by 4 tiles, night by 3 and rain by 2, but never to less than 3. You still see all of the building you are in. Rain drowns out other people's footsteps too, but leaves everyone's footprints on open ground for 2 seconds. Every 8 to 16 seconds, lightning shows everyone the whole map for half a second, apart from what is under a roof. There is no weather underground, in the Barrows race or in the arena.
- The host picks the map: the town, the Wilderness around Ferox Enclave, the elven city of Prifddinas, or the Barrows, which has two games of its own (see below). The choice is at the top of the screen in the lobby.
- The table in the map room, on the corner of the bank (the watch room in the Wilderness, the Grand Library in Prifddinas), tells how many people are in each room (T). It cannot tell who they are, and counts bodies too.
- Every player gets a different task list: one simple task, such as picking a lock in the market, and two in two parts, such as building a raft and then sailing it. The parts go in order. There is an activity for each of the 24 skills, each in a place of its own, and six or more players cover them all between them. The yellow arrows show where to go next (E). So do the blue exclamation points on the minimap. Walking away or a meeting cancels the task.
- PKers get a list of their own to pretend with, but cannot do tasks.
- Clue scrolls: one in three finished tasks (or one in three kills, for a PKer) comes with a scroll, which only its owner knows about. It has three steps, or as many as the host chooses: emotes to do somewhere, anagrams of places, maps with an X, or directions from the bell, digging (H) for all but the emotes. The casket at the end holds full run energy, something silly and now and then something rare. You lose yours if you die. There are none in the Barrows.
- PKers kill the nearest skiller in reach (Q), then have to wait. Distance is counted in steps, so walls and counters get in the way. The wait starts again after every meeting.
- Once a round, from one meeting to the next, each PKer can cast ice barrage (Z, or right-click someone) on a skiller they can see. It holds them where they stand, though they can still do whatever is in reach. One in five splashes and does nothing, and that still uses it up. It has a cooldown of its own, so a PKer can freeze someone and then kill them. Everyone who can see it gets to see who cast it.
- Each PKer has a bounty on one skiller, which only they know about. Killing that one cuts their next wait by half, or by as much as the host chooses, and gives them another.
- PKers can also use the trapdoors (V), which join the kitchen and herb garden, the mine and fishing dock, the chapel and agility course, the rune tower and workshop, the slayer cave and archery range, and the warriors' guild and infirmary. Then they have to wait 6 seconds.
- PKers can sabotage everyone, once every 30 seconds between them:
  - Lights out (1): skillers see only 2 tiles until both lighthouse braziers are relit.
  - Elvarg (2), the green dragon: the PKers win unless two different players each fire a ballista within 45 seconds. They stand at the top of the two towers, on either side of the bank.
  - Teleblock (3): pick a place, and nobody alive can walk through its doors for 9 seconds. Trapdoors still work.
  - Random events (4): a visitor turns up for every living player, PKers too, picked at random for each. It interrupts whatever they are doing. Deal with yours within 18 seconds and you can run without tiring for a while. Get it wrong, or ignore them, and you end up somewhere else with no energy.
  - Anyone alive can put the first two right (F). The bell cannot be rung meanwhile, but reporting a body ends a sabotage.
- Once a game, 90 seconds in, there is a group event that is worth turning up for. Staves and bows reach it from 3 tiles away, and everything else from 2. The host can change when it comes, turn it off with 0, or choose which comes first. The others follow in later games, with no repeats until every one has come. In the lobby, the host can bring any of them in for practice, where nobody dies, nothing drops, and bots join in.
- Report a body within 2 tiles (R), or ring the bell south of the bank once per game (B).
- In a meeting you only see the voting board, its chat and the world map (W), and the server sends nobody's place, as what people were doing when it was called would give them away.
- Meetings start with a discussion, when nobody can vote. Then voting opens, and closes early once everyone has voted. Ties and skips throw nobody out. Otherwise everyone watches the player being thrown to a dragon, and learns their role once the fire is out.
- Skillers win by finishing every task between them, or by voting out every PKer. PKers win once they match the skillers in number.
- When a game ends, the winners get a scene of their own, which can be skipped after 5 seconds, then a summary shows how it went for everyone: tasks, tiles walked, ticks wasted standing around while alive, kills, bodies reported, sabotages fixed and votes for a PKer.
- Ghosts see everything, but only other ghosts can hear them. Their tasks still count, and they can keep doing them. They walk straight through walls and anything else, and can use the map table and the magic ball.
- If someone loses connection or refreshes, their character stands still and waits for them for a minute (15 seconds in the lobby), and meetings do not wait for their vote. After that they are out, along with their tasks, and everyone is told whether they were a PKer. The same goes for pressing Leave.
- Anyone who joins during a game watches it as a ghost, and plays in the next one.
- Chat shows over people's heads as well as in the chat box.
- The map, the settings, and the Collection Log and emotes each have a panel. Panels can be minimized with the button in their corner, except the voting board and the last of those. The map (with the settings) and the chat each have a size of their own, for everything in them, from 75% to 200%, which the browser remembers.
- The world map (W) fills the screen, with every building named, your next steps and where you are. Click it to walk. It never shows anyone else. In a meeting it only shows the rooms, and where you were when it was called.
- Sound can be muted (M) or turned down with the slider. The browser remembers both. Footsteps, emotes, kills, repairs and teleblocks get quieter with distance, and cannot be heard from far away. You only hear people you can see, so that sounds give nothing away. Alarms, the bell and the dragon reach everyone.

In the lobby, everyone can pick an outfit that nobody else is wearing or design their own, do any of the tasks for fun, use the trapdoors and, with the ancient staff, cast ice barrage on each other (Z for the nearest, or right-click someone), which only looks real there. With the dragon claws, dragon dagger, voidwaker or Armadyl godsword, right-click someone and choose Spec to run up and use its special attack on them, also only for show. The scythe of vitur, Tumeken's shadow and twisted bow have Attack there instead, and the last two shoot from a distance. Those do not count towards the game.

### The PvP arena

Two teams fight until only one has anyone left. The host picks who is on which, in the lobby's list of players. Two players are enough, and bots can play.

- Everyone has 200 health and 20 sharks, which heal 50 each (5, the last slot of the hotbar). The host can change all three, up to 1000 health, 28 sharks and 200 healed. Eating holds up your next attack.
- Click someone on the other team to attack them, and keep at it until you walk away. Melee reaches 1 tile, and staves, bows and the crossbow 6.
- Everyone brings four weapons, unlocked or not, but only for the fight. In the lobby, click the hotbar at the bottom to choose them. The browser remembers them. In the fight, 1 to 4 or a click equips one.
- A special attack (Space) makes your next attack hit as hard as it does in the lobby. Switching weapons first cancels it. It uses 50% of your special attack energy, which comes back at 2% a second. With the ancient staff it is ice barrage, which can freeze and uses only 25%. Other attacks hit much lower.
- Some weapons do more. Verac's flail gets a second try whenever it would miss. So does Osmumten's fang, which never hits for very little either, and its special attack uses only 25%. The granite maul's special attack hits twice, back to back. It comes at once, on top of the usual ones and even while you eat, but it uses all 100%. The dragon warhammer's weakens whoever it hits: everyone hits them 30% harder for 6 seconds. The Zaryte crossbow's never misses. Dinh's bulwark halves the damage you take while you hold it, and its special attack hits everyone around you, but it is slow to put up or away.
- Everyone sees the final kill in slow motion, from close up, before the end scene.
- After 10 minutes the team with the most people standing wins, or the most health if that is even.
- Nothing you do there counts towards the Collection Log.

`arena.py` has the rules and `static/arena.js` what is drawn.

### The Barrows

The host picks between a race and a game with PKers. Bots only play in the one with PKers. There are no group events.

#### Race

Everyone is for themselves, with no PKers, tasks or meetings. One player is enough to start, to race the clock.

- Six mounds stand around the camp, each with a brother's crypt under it. Right-click a mound and choose Dig, or stand on it and press E. The stairs lead back up.
- Search the sarcophagus and that brother comes for you. You fight back by yourself, and step away or attack him again (A) as you like. Turn on the prayer that blocks him: Magic (S) for Ahrim, Missiles (D) for Karil and Melee (F) for the other four. It goes off when he is beaten.
- Dharok hits harder the closer he is to death, Verac sometimes hits through prayer, Guthan heals himself, Torag drains your run energy and Ahrim weakens you.
- One of the six is not in his crypt: a hidden tunnel is there instead. It is picked at random for each player, so following someone does not help. It opens once you have beaten the other five.
- The tunnels are a maze of nine rooms with some doors locked, different every game but the same for everyone. Your character goes round the locked doors they have seen.
- Doors with a glowing sign have a puzzle: one on the way to the chest, the one into its room, and sometimes one the wrong way. Walk into the door, then pick which picture comes next (1 to 3). A wrong answer changes the pictures. In a race everyone solves their own. With PKers about, a solved door is open to all.
- Touch the chest in the middle and the last brother comes for you. Beat him and open it first to win.
- If you die, you go back to the mound or the start of the tunnels, and keep the brothers you have beaten. Hitpoints come back slowly between fights.
- The list of players shows how many brothers each has beaten. Everyone can chat all the way through. Your kill count of each brother is kept from game to game, and unlocks his gear, but nothing else done here counts towards capes or weapons.

#### PKers

Roles, kills, ice barrage, bodies, meetings and voting work as on the other maps. It needs 4 players.

- Everyone gets a route of four brothers instead of tasks, to beat in order. The yellow arrow shows the next mound. The routes cover the six crypts evenly. PKers get one to pretend with, which does not count.
- Brothers fight as in the race, but only knock you out: you wake on top of the mound. So any body is a PKer's work. It stays where it fell until someone digs in and finds it.
- Once every skiller has finished their route, everyone is told whose crypt the hidden tunnel is in, and it opens for all. The skillers win when one of them opens the chest, after beating the brother who guards it. PKers can't open it, and nor can ghosts, though ghosts can finish their routes.
- Meetings take everyone back to the camp, where the bell and the magic ball are.
- PKers can use the loose slab in each crypt (V), a secret passage to another: Verac's and Guthan's, Dharok's and Torag's, Ahrim's and Karil's.
- PKers can sabotage once every 30 seconds between them:
  - Snuff candles (1): skillers underground see only 2 tiles until both braziers at the camp are relit.
  - Cave-in (2): pick a mound, and nobody can dig into it or climb out for 12 seconds. The passages still work.
  - Restless brother (3): brothers come out of the ground for a skiller and one other person, who can be a PKer, so being attacked proves nothing. Beating one does not count.

`barrows.py` has the rules of both and `static/barrows.js` the brothers, mounds and winner's scene.

### Lobby settings

| Setting | Normally | Limits |
|---|---|---|
| Barrows game | Race | Race, PKers |
| Roofs | On | On, Off |
| PKers | Auto | Empty for Auto, or 1, 2 (needs 6 players), 3 (needs 8) |
| Skiller vision | 7 tiles | 3 to 11 |
| PKer vision | 7 tiles | 3 to 11 |
| Weather and night | Off | Off, Fog, Rain, Night |
| Clue scroll | 3 steps | 1 to 8 |
| Skiller energy | Normal | Normal, or Infinite so that they can always run |
| PKer energy | Normal | Normal, or Infinite |
| Kill distance | 1 tile | 1 to 3 |
| Kill cooldown | 24s | 6s to 60s |
| Bounty bonus | 50% | 1% to 90% sooner, or 0 for no bounties |
| Freeze time (ice barrage) | 9s | 0s (no ice barrage) to 30s |
| Freeze cooldown (at the start and after each meeting) | 15s | 0s to 60s |
| Freeze distance | 5 tiles | 1 to 10 |
| Meeting cooldown (the bell, at the start and after each meeting) | 15s | 0s to 120s |
| Discussion time | 30s | 0s to 120s |
| Voting time | 45s | 15s to 180s |

The first kill of a game never has to wait more than 15 seconds. The choices are in `SETTINGS` in `game.py`. Times should be whole multiples of 3 seconds, to land on a tick.

## Keeping secrets

The server decides everything, and `state_for` in `game.py` is the only place that chooses what each player is told. Anything new that a player should not know has to be left out there. `tests/test_rules.py` plays random games to check for leaks. Each player gets a key when they join, which is how they come back after losing connection, so it must never be sent to anyone else.

## Limits

The server limits messages, chat, joining and connections. It tells visitors apart by Cloudflare's `CF-Connecting-IP` header, which it trusts only on Render, and from this computer, where a Cloudflare Tunnel connects.


## Files

- `game.py`: the rules, with no networking
- `static/sounds.js`: every sound, made in code, and when each one plays
- `events.py`: the random events
- `barrows.py`: the Barrows, both the race and the game with PKers
- `arena.py`: the PvP arena
- `weather.py`: fog, rain and nightfall, drawn by `static/weather.js`
- `doors.py`: the puzzles on doors in its tunnels
- `delve.py`: how bots play there
- `progress.py`: what the Collection Log counts: skill progress and other achievements, and what they unlock
- `tasks.py`: the 24 activities, the tasks made from them, and the lists dealt to players
- `server.py`: the web server and connections
- `map.json`, `wilderness.json`, `prifddinas.json`, `arena.json` and `barrows.json`: the maps, as rows of floor and object letters. Any object blocks its tile. `static/mapart.js` shows what each letter draws.
- `static/`: the page. All the art is drawn in code, 32 pixels to a tile: `pixels.js` has the tools, `characters.js` the people, `pictures.js` the task windows, `emotes.js` the skill capes and emotes, `gear.js` the weapons and shields, `attacks.js` their usual attacks, `visitors.js` the random events, `mapart.js` the map, `cuts.js` the quick changes of scene, such as into a meeting, and `scenes.js` the title screen and cut scenes.

The home page lists the commit messages under Changes. Run `python log_changes.py "The message"` before each commit to add its message.

Tests: `python -m pytest`

The fonts are the RuneLite RuneScape fonts. Unofficial fan project, not affiliated with Jagex.
