"""How many tasks of each skill someone has finished, what else they have done,
and the capes, weapons and shields that earns.

Nothing is stored here. Each player's browser keeps their own counts, signed so
that the server can tell if they were made up.
"""

import hashlib
import hmac
import logging
import os
import secrets

# In the order of CAPE_NAMES in static/characters.js, after "None"
SKILLS = [
    "attack", "strength", "defence", "ranged", "prayer", "magic", "runecraft", "hitpoints", "crafting", "mining",
    "smithing", "fishing", "cooking", "firemaking", "woodcutting", "agility", "herblore", "thieving", "fletching",
    "slayer", "farming", "construction", "hunter", "sailing",
]  # fmt: skip
SKILL_OF = {"herbs": "farming", "potion": "herblore"}  # The activities not named after their skill
TASKS_FOR_CAPE = 3
# Counted after the skills. New ones go last, so that everyone keeps their old counts,
# and "serpentine" has to stay although it no longer unlocks anything.
STATS = ["wins", "kills", "backstabs", "teleblocked", "selfReports", "burned", "survived", "secret", "megas", "barrows", "diaries", "clues", "rangerhat", "pickaxe", "blowpipe", "trident", "serpentine", "bowfa", "doubles", "warhammer", "zaryte", "bosses", "kbdSlain", "jadSlain", "zulrahSlain", "hunllefSlain", "bounties", "untouched", "rightVotes", "reports", "repairs", "framed", "spoon", "ghostTasks", "goblin", "rangerboots", "wizardboots", "wildyWins", "skillerWins", "raceWins", "arenaWins", "frozen", "nightKills", "chased", "ahrimKills", "dharokKills", "guthanKills", "karilKills", "toragKills", "veracKills", "allPools"]
SLAIN = [stat for stat in STATS if stat.endswith("Slain")]  # "everyBoss" is the lowest of these.
WINS = len(SKILLS)  # Where the wins as a PKer are
WINS_FOR_CAPE = 1
# What can be wielded from the bank, by the count of which stat unlocks it, or
# another one in "also", or of which skill's tasks. The art is in static/gear.js.
ITEMS = {
    "dds": {"name": "Dragon dagger", "slot": "weapon", "stat": "backstabs", "needed": 1, "how": "Kill a skiller from behind"},
    "scimitar": {"name": "Dragon scimitar", "slot": "weapon", "stat": "kills", "needed": 1, "how": "Kill a skiller"},
    "staff": {"name": "Ancient staff", "slot": "weapon", "stat": "teleblocked", "needed": 1, "how": "Kill a skiller in a teleblocked place"},
    "voidwaker": {"name": "Voidwaker", "slot": "weapon", "stat": "selfReports", "needed": 1, "how": "Report your own kill as a PKer"},
    "whip": {"name": "Abyssal whip", "slot": "weapon", "stat": "kills", "needed": 1, "how": "Kill a skiller"},
    "godsword": {"name": "Armadyl godsword", "slot": "weapon", "stat": "kills", "needed": 5, "how": "Kill 5 skillers", "twoHanded": True},
    "claws": {"name": "Dragon claws", "slot": "weapon", "stat": "secret", "needed": 1, "how": "Enter a secret code in the Collection Log", "twoHanded": True},
    "scythe": {"name": "Scythe of vitur", "slot": "weapon", "stat": "megas", "needed": 1, "how": "Enter a secret code in the Collection Log", "twoHanded": True},
    "shadow": {"name": "Tumeken's shadow", "slot": "weapon", "stat": "megas", "needed": 1, "how": "Enter a secret code in the Collection Log", "twoHanded": True},
    "twistedbow": {"name": "Twisted bow", "slot": "weapon", "stat": "megas", "needed": 1, "how": "Enter a secret code in the Collection Log", "twoHanded": True},
    "greataxe": {"name": "Dharok's greataxe", "slot": "weapon", "stat": "barrows", "needed": 1, "also": {"stat": "dharokKills", "needed": 5}, "how": "Beat Dharok 5 times, or survive a Barrows game with PKers", "twoHanded": True},
    "pickaxe": {"name": "3rd age pickaxe", "slot": "weapon", "stat": "pickaxe", "needed": 1, "how": "Finish clue scrolls. 1 casket in 50 has it"},
    "blowpipe": {"name": "Toxic blowpipe", "slot": "weapon", "stat": "blowpipe", "needed": 1, "how": "A drop from Zulrah, 1 time in 10", "twoHanded": True},
    "trident": {"name": "Trident of the swamp", "slot": "weapon", "stat": "trident", "needed": 1, "how": "A drop from Zulrah, 1 time in 10"},
    "bowfa": {"name": "Bow of Faerdhinen", "slot": "weapon", "stat": "bowfa", "needed": 1, "how": "A drop from Hunllef, 1 time in 10 if you survive it", "twoHanded": True},
    "maul": {"name": "Granite maul", "slot": "weapon", "stat": "doubles", "needed": 1, "how": "Kill 2 skillers in one game", "twoHanded": True},
    "warhammer": {"name": "Dragon warhammer", "slot": "weapon", "stat": "warhammer", "needed": 1, "how": "A drop from KBD, 1 time in 10"},
    "zaryte": {"name": "Zaryte crossbow", "slot": "weapon", "stat": "zaryte", "needed": 1, "how": "A drop from Jad, 1 time in 10"},
    "dragonaxe": {"name": "Dragon axe", "slot": "weapon", "stat": "woodcutting", "needed": 5, "how": "Finish 5 woodcutting tasks"},
    "harpoon": {"name": "Dragon harpoon", "slot": "weapon", "stat": "fishing", "needed": 5, "how": "Finish 5 fishing tasks"},
    "fang": {"name": "Osmumten's fang", "slot": "weapon", "stat": "attack", "needed": 5, "how": "Finish 5 attack tasks"},
    "darkbow": {"name": "Dark bow", "slot": "weapon", "stat": "nightKills", "needed": 1, "how": "Kill a skiller in a game at night", "twoHanded": True},
    "shortbow": {"name": "Magic shortbow", "slot": "weapon", "stat": "chased", "needed": 1, "how": "Kill a skiller who is running away from you", "twoHanded": True},
    "ahrimstaff": {"name": "Ahrim's staff", "slot": "weapon", "stat": "ahrimKills", "needed": 5, "how": "Beat Ahrim 5 times in the Barrows"},
    "warspear": {"name": "Guthan's warspear", "slot": "weapon", "stat": "guthanKills", "needed": 5, "how": "Beat Guthan 5 times in the Barrows", "twoHanded": True},
    "karilbow": {"name": "Karil's crossbow", "slot": "weapon", "stat": "karilKills", "needed": 5, "how": "Beat Karil 5 times in the Barrows", "twoHanded": True},
    "hammers": {"name": "Torag's hammers", "slot": "weapon", "stat": "toragKills", "needed": 5, "how": "Beat Torag 5 times in the Barrows", "twoHanded": True},
    "flail": {"name": "Verac's flail", "slot": "weapon", "stat": "veracKills", "needed": 5, "how": "Beat Verac 5 times in the Barrows", "twoHanded": True},
    "cracker": {"name": "Christmas cracker", "slot": "weapon", "stat": "clues", "needed": 3, "how": "Finish 3 clue scrolls"},
    "dinhs": {"name": "Dinh's bulwark", "slot": "weapon", "stat": "survived", "needed": 5, "how": "Survive 5 games", "twoHanded": True},
    "antidragon": {"name": "Anti-dragon shield", "slot": "shield", "stat": "burned", "needed": 1, "how": "Get burned by Elvarg as a skiller"},
    "defender": {"name": "Dragon defender", "slot": "shield", "stat": "survived", "needed": 1, "how": "Survive a game"},
    "elysian": {"name": "Elysian spirit shield", "slot": "shield", "stat": "survived", "needed": 3, "how": "Survive 3 games"},
    "slayer": {"name": "Slayer helmet", "slot": "hat", "stat": "bosses", "needed": 4, "how": "Help to beat KBD, Jad, Zulrah and Hunllef"},
    "slayerkbd": {"name": "Black slayer helmet", "slot": "hat", "stat": "kbdSlain", "needed": 10, "how": "Help to beat KBD 10 times"},
    "slayerjad": {"name": "Molten slayer helmet", "slot": "hat", "stat": "jadSlain", "needed": 10, "how": "Help to beat Jad 10 times"},
    "slayerzulrah": {"name": "Toxic slayer helmet", "slot": "hat", "stat": "zulrahSlain", "needed": 10, "how": "Help to beat Zulrah 10 times"},
    "slayerhunllef": {"name": "Crystal slayer helmet", "slot": "hat", "stat": "hunllefSlain", "needed": 10, "how": "Help to beat Hunllef 10 times"},
    "ghostly": {"name": "Ghostly robes", "slot": "body", "stat": "ghostTasks", "needed": 10, "how": "Finish 10 tasks as a ghost"},
    "glory": {"name": "Amulet of glory", "slot": "neck", "stat": "skillerWins", "needed": 5, "how": "Win 5 games as a skiller"},
    "fury": {"name": "Amulet of fury", "slot": "neck", "stat": "jadSlain", "needed": 5, "how": "Help to beat Jad 5 times"},
    "barrowsgloves": {"name": "Barrows gloves", "slot": "gloves", "stat": "raceWins", "needed": 1, "how": "Win a Barrows Race"},
    "voidgloves": {"name": "Void knight gloves", "slot": "gloves", "stat": "arenaWins", "needed": 1, "how": "Win a game in the PvP arena"},
    "blackdhide": {"name": "Black d'hide armour", "slot": "body", "stat": "wildyWins", "needed": 1, "how": "Win a game in the Wilderness, as a skiller or a PKer"},
    "elderrobes": {"name": "Elder chaos druid robes", "slot": "body", "stat": "wildyWins", "needed": 5, "how": "Win 5 games in the Wilderness, as a skiller or a PKer"},
    "voidrobes": {"name": "Void knight robes", "slot": "body", "stat": "arenaWins", "needed": 3, "how": "Win 3 games in the PvP arena"},
    "mystic": {"name": "Mystic robes", "slot": "body", "stat": "frozen", "needed": 10, "how": "Freeze 10 skillers with ice barrage"},
    "ahrimbody": {"name": "Ahrim's robes", "slot": "body", "stat": "ahrimKills", "needed": 3, "how": "Beat Ahrim 3 times in the Barrows"},
    "dharokbody": {"name": "Dharok's armour", "slot": "body", "stat": "dharokKills", "needed": 3, "how": "Beat Dharok 3 times in the Barrows"},
    "crystalbody": {"name": "Crystal armour", "slot": "body", "stat": "hunllefSlain", "needed": 3, "how": "Help to beat Hunllef 3 times"},
    "guthanbody": {"name": "Guthan's armour", "slot": "body", "stat": "guthanKills", "needed": 3, "how": "Beat Guthan 3 times in the Barrows"},
    "karilbody": {"name": "Karil's armour", "slot": "body", "stat": "karilKills", "needed": 3, "how": "Beat Karil 3 times in the Barrows"},
    "toragbody": {"name": "Torag's armour", "slot": "body", "stat": "toragKills", "needed": 3, "how": "Beat Torag 3 times in the Barrows"},
    "veracbody": {"name": "Verac's armour", "slot": "body", "stat": "veracKills", "needed": 3, "how": "Beat Verac 3 times in the Barrows"},
    "bandos": {"name": "Bandos armour", "slot": "body", "stat": "everyBoss", "needed": 5, "how": "Help to beat KBD, Jad, Zulrah and Hunllef 5 times each"},
    "elderhood": {"name": "Elder chaos hood", "slot": "hat", "stat": "wildyWins", "needed": 3, "how": "Win 3 games in the Wilderness, as a skiller or a PKer"},
    "voidmelee": {"name": "Void melee helm", "slot": "hat", "stat": "attack", "needed": 10, "how": "Finish 10 attack tasks"},
    "voidranger": {"name": "Void ranger helm", "slot": "hat", "stat": "ranged", "needed": 10, "how": "Finish 10 ranged tasks"},
    "voidmage": {"name": "Void mage helm", "slot": "hat", "stat": "magic", "needed": 10, "how": "Finish 10 magic tasks"},
    "ahrimhelm": {"name": "Ahrim's hood", "slot": "hat", "stat": "ahrimKills", "needed": 1, "how": "Beat Ahrim once in the Barrows"},
    "dharokhelm": {"name": "Dharok's helm", "slot": "hat", "stat": "dharokKills", "needed": 1, "how": "Beat Dharok once in the Barrows"},
    "crystalhelm": {"name": "Crystal helm", "slot": "hat", "stat": "hunllefSlain", "needed": 1, "how": "Help to beat Hunllef once"},
    "guthanhelm": {"name": "Guthan's helm", "slot": "hat", "stat": "guthanKills", "needed": 1, "how": "Beat Guthan once in the Barrows"},
    "karilhelm": {"name": "Karil's coif", "slot": "hat", "stat": "karilKills", "needed": 1, "how": "Beat Karil once in the Barrows"},
    "toraghelm": {"name": "Torag's helm", "slot": "hat", "stat": "toragKills", "needed": 1, "how": "Beat Torag once in the Barrows"},
    "verachelm": {"name": "Verac's helm", "slot": "hat", "stat": "veracKills", "needed": 1, "how": "Beat Verac once in the Barrows"},
    "neitiznot": {"name": "Helm of Neitiznot", "slot": "hat", "stat": "repairs", "needed": 5, "how": "Help to fix 5 sabotages"},
    "santahat": {"name": "Santa hat", "slot": "hat", "stat": "skillerWins", "needed": 10, "how": "Win 10 games as a skiller"},
    "hweenmask": {"name": "Red halloween mask", "slot": "hat", "stat": "ghostTasks", "needed": 5, "how": "Finish 5 tasks as a ghost"},
    "goblin": {"name": "Goblin mask", "slot": "hat", "stat": "goblin", "needed": 1, "how": "Enter a secret code in the Collection Log"},
    "rangerhat": {"name": "Ranger hat", "slot": "hat", "stat": "rangerhat", "needed": 1, "how": "Finish clue scrolls. 1 casket in 50 has it"},
    "rangerboots": {"name": "Ranger boots", "slot": "boots", "stat": "rangerboots", "needed": 1, "how": "Finish clue scrolls. 1 casket in 50 has them"},
    "wizardboots": {"name": "Wizard boots", "slot": "boots", "stat": "wizardboots", "needed": 1, "how": "Finish clue scrolls. 1 casket in 50 has them"},
    "dragonboots": {"name": "Dragon boots", "slot": "boots", "stat": "wins", "needed": 10, "how": "Win 10 games as a PKer"},
    "treads": {"name": "Avernic treads (max)", "slot": "boots", "stat": "everyBoss", "needed": 5, "how": "Help to beat each of the four group events 5 times"},
}  # fmt: skip
# What can be shown after someone's name, by the same counts. "tasks" is all of the
# skills together.
TITLES = {
    "skiller": {"name": "the Skiller", "stat": "tasks", "needed": 25, "how": "Finish 25 tasks"},
    "backstabber": {"name": "the Backstabber", "stat": "backstabs", "needed": 5, "how": "Kill 5 skillers from behind"},
    "bountyhunter": {"name": "the Bounty Hunter", "stat": "bounties", "needed": 5, "how": "Claim 5 bounties as a PKer"},
    "untouchable": {"name": "the Untouchable", "stat": "untouched", "needed": 1, "how": "Win as a PKer without getting a single vote"},
    "detective": {"name": "the Detective", "stat": "rightVotes", "needed": 10, "how": "Vote for a PKer 10 times as a skiller"},
    "gravedigger": {"name": "the Gravedigger", "stat": "reports", "needed": 10, "how": "Report 10 bodies"},
    "handyman": {"name": "the Handyman", "stat": "repairs", "needed": 10, "how": "Help to fix 10 sabotages"},
    "survivor": {"name": "the Survivor", "stat": "survived", "needed": 10, "how": "Survive 10 games"},
    "treasurehunter": {"name": "the Treasure Hunter", "stat": "clues", "needed": 5, "how": "Finish 5 clue scrolls"},
    "scapegoat": {"name": "the Scapegoat", "stat": "framed", "needed": 3, "how": "Get voted out as a skiller 3 times"},
    "spooky": {"name": "the Spooky", "stat": "ghostTasks", "needed": 3, "how": "Finish 3 tasks as a ghost"},
    "rat": {"name": "the Rat", "stat": "megas", "needed": 1, "how": "Enter a secret code in the Collection Log"},
    "spoon": {"name": "the Spoon", "stat": "spoon", "needed": 1, "how": "Enter a secret code in the Collection Log"},
    "emo": {"name": "the Emo", "stat": "secret", "needed": 1, "how": "Enter a secret code in the Collection Log"},
    "mindgoblin": {"name": "the Mind Goblin", "stat": "goblin", "needed": 1, "how": "Enter a secret code in the Collection Log"},
}  # fmt: skip
# Emotes that have to be unlocked. How they look is in static/emotes.js.
EMOTES = {
    "energy": {"name": "White Monster", "stat": "allPools", "needed": 1, "how": "Use all 3 energy pools in one game"},
}

# About how many games it takes to get one of each, as a guess, to sort the Collection Log from easy to hard. You are a
# PKer in about one game in four. A drop counts the tries it takes, such as 50 caskets.
ONLY_CODE = 10**6
EFFORT = {
    **dict.fromkeys(SKILLS, 1.5), "tasks": 0.15, "ghostTasks": 0.6, "reports": 1, "repairs": 0.7, "rightVotes": 1.5, "framed": 4,
    "skillerWins": 2, "survived": 2, "burned": 4, "clues": 2, "raceWins": 4, "arenaWins": 2.1, "wildyWins": 3, "barrows": 3,
    "kills": 2, "backstabs": 4, "teleblocked": 5, "selfReports": 5.5, "chased": 4.5, "nightKills": 6, "doubles": 6.5, "bounties": 6, "frozen": 3,
    "wins": 6, "untouched": 15, "bosses": 3, "everyBoss": 12, **dict.fromkeys(SLAIN, 5),
    **dict.fromkeys((stat for stat in STATS if stat.endswith("Kills") and stat != "nightKills"), 0.7),
    **dict.fromkeys(("blowpipe", "trident", "warhammer", "zaryte"), 50), "bowfa": 70,
    **dict.fromkeys(("rangerhat", "pickaxe", "rangerboots", "wizardboots"), 100),
    **dict.fromkeys(("secret", "megas", "goblin", "spoon", "diaries"), ONLY_CODE),
}  # fmt: skip


def effort(thing):
    """About how many games something in ITEMS or TITLES takes, the easier way if there are two"""
    return min(EFFORT[way["stat"]] * way["needed"] for way in (thing, thing.get("also")) if way)


# Every weapon but those that only come from a code. All of them earn the Quest Cape.
QUEST_WEAPONS = [key for key, item in ITEMS.items() if item["slot"] == "weapon" and item["stat"] not in ("secret", "megas")]
MAX_CAPE = len(SKILLS) + 1
# A salt and hash of the admin code, which unlocks everything. The code itself is
# not written down anywhere here, as anyone can read this. Capitals don't matter.
ADMIN_CODE = ("ba2ddef121e1144f198bb03fd6470743", "87220fc280c4990becfe1dea47b9ef9703e219e8149d0758b1593368167bf1c4")
# The same for the code that unlocks the dragon claws and the Emo
CLAWS_CODE = ("fedfc2220c34835ec14c4b8cb79f037d", "21bfb5622b641e51b6f5d11d9681055cfa996b316580003cbf28607937ab2a89")
# And for the one that unlocks the scythe, shadow and twisted bow, and the Rat
MEGAS_CODE = ("1c38a7ac9cec964337bee913944c66c8", "bece49d3a86b53a841b26679fa4eb495ac03b64bd0253ff13113ec58477ab7c0")
# And for the one that unlocks Dharok's greataxe and the Spoon
AXE_CODE = ("fd6d108ebc1ac9aaf4534a2f4252d467", "8db5f98ace7bc6a82127b3046994b8b393f52b483555bd3eedf93d96022cae50")
# And for the one that unlocks the Achievement Cape
CAPES_CODE = ("1a651340c26fd1f999bac2d6d5b28861", "ee98b94a11be3f2a3c062b6fc7d3a048779f56655acae93861b709956820b7be")
# And for the one that unlocks the goblin mask and the Mind Goblin
GOBLIN_CODE = ("7f542c9d5058201179f13345f71553b3", "e7f358da6cb03fa79ef648aefca320ef74446a5732e3101e6328bcbd1deac8c1")
# And for the one that empties the Collection Log of whoever enters it, once they are sure
RESET_CODE = ("bd3bc7ef8a4b6a35e9df081cf9d43f96", "5119e2d8dd4d0814dae424587304063dd5c392811e02ca5162472072a726aafe")
FIRE_CAPE = MAX_CAPE + 1
ACHIEVEMENT_CAPE = FIRE_CAPE + 1
QUEST_CAPE = FIRE_CAPE + 2
# The capes of the gods, in order after those: Saradomin's for skillers who find
# PKers, Zamorak's for PKers, and Guthix's for a balance of the two. Pete Kayer's
# is made like them, and is for the arena, and so is Ava's assembler, for ranged tasks.
# The Void cape is for kills at night, the Infernal cape for beating Jad again and again,
# and Dizana's quiver for the arena, as hers is for the Colosseum.
GOD_CAPES = {
    "Imbued Saradomin cape": {"needed": {"rightVotes": 5}, "how": "Vote for a PKer 5 times as a skiller"},
    "Imbued Guthix cape": {"needed": {"kills": 3, "rightVotes": 3}, "how": "Keep the balance: kill 3 skillers as a PKer, and vote for a PKer 3 times as a skiller"},
    "Imbued Zamorak cape": {"needed": {"kills": 10}, "how": "Kill 10 skillers"},
    "Pete Kayer cape": {"needed": {"arenaWins": 10}, "how": "Win 10 games in the PvP arena"},
    "Ava's assembler": {"needed": {"ranged": 5}, "how": "Finish 5 ranged tasks"},
    "Void cape": {"needed": {"nightKills": 5}, "how": "Kill 5 skillers in games at night"},
    "Infernal cape": {"needed": {"jadSlain": 15}, "how": "Help to beat Jad 15 times"},
    "Dizana's quiver": {"needed": {"arenaWins": 15}, "how": "Win 15 games in the PvP arena"},
}
LAST_CAPE = QUEST_CAPE + len(GOD_CAPES)


def efforts():
    """The effort of everything in the Collection Log. The capes are by number, from 1."""
    skill = TASKS_FOR_CAPE * EFFORT[SKILLS[0]]
    capes = [skill] * len(SKILLS) + [skill * len(SKILLS), WINS_FOR_CAPE * EFFORT["wins"], ONLY_CODE, sum(effort(ITEMS[key]) for key in QUEST_WEAPONS)]
    capes += [sum(EFFORT[stat] * needed for stat, needed in cape["needed"].items()) for cape in GOD_CAPES.values()]
    return {"items": {key: effort(one) for key, one in ITEMS.items()}, "titles": {key: effort(one) for key, one in TITLES.items()}, "capes": capes}


ON_RENDER = os.environ.get("RENDER") == "true"
# Changing the key wipes out everybody's progress. Render makes it, as set out
# in render.yaml. Anywhere else, cheating only fools yourself.
KEY = os.environ.get("PROGRESS_KEY") or (secrets.token_hex() if ON_RENDER else "only for testing")
if ON_RENDER and "PROGRESS_KEY" not in os.environ:
    logging.warning("PROGRESS_KEY is not set, so progress will be lost at the next restart.")
# Goes into every signature. Raising it resets everybody's Collection Log, whatever
# the key. In static/client.js, raise it in the same way so that browsers forget theirs.
EDITION = 2
KEPT = not ON_RENDER or "PROGRESS_KEY" in os.environ


def none():
    return [0] * (len(SKILLS) + len(STATS))


def _signature(text):
    return hmac.new(KEY.encode(), f"{EDITION}|{text}".encode(), hashlib.sha256).hexdigest()[:32]


def sign(counts):
    text = ".".join(map(str, counts))
    return text + ":" + _signature(text)


def read(token):
    """The counts in a token from sign(), or all zeros if it is not one of ours."""
    if not isinstance(token, str) or not token.isascii() or len(token) > 400:
        return none()
    text, _, signature = token.partition(":")
    if not hmac.compare_digest(_signature(text).encode(), signature.encode()):
        return none()
    counts = [int(n) for n in text.split(".")]
    return (counts + none())[: len(none())]


def add(counts, activity):
    """Counts one more task. Gives its skill, and the names of any capes it earned."""
    skill = SKILL_OF.get(activity, activity)
    counts[SKILLS.index(skill)] += 1
    earned = []
    if counts[SKILLS.index(skill)] == TASKS_FOR_CAPE:
        earned = [skill] + (["max"] if min(counts[:WINS]) >= TASKS_FOR_CAPE else [])
    return skill, earned


def index_of(stat):
    """Where a stat is among the counts, or how many tasks of a skill"""
    return SKILLS.index(stat) if stat in SKILLS else WINS + STATS.index(stat)


def adds_to(stat):
    """What goes up with a stat: itself, and for a boss perhaps the lowest of them all"""
    return (stat, "everyBoss") if stat in SLAIN else (stat,)


def count_of(counts, stat):
    if stat == "everyBoss":
        return min(counts[index_of(one)] for one in SLAIN)
    return sum(counts[:WINS]) if stat == "tasks" else counts[index_of(stat)]


def may_emote(counts, kind):
    return kind in EMOTES and count_of(counts, EMOTES[kind]["stat"]) >= EMOTES[kind]["needed"]


def emotes_won(counts, stat):
    """The emotes that the last one of a stat unlocked"""
    return [emote["name"] for emote in EMOTES.values() if emote["stat"] == stat and emote["needed"] == count_of(counts, stat)]


def titles_won(counts, stat):
    """The titles that the last one of a stat unlocked"""
    return [f'title "{title["name"]}"' for title in TITLES.values() if title["stat"] == stat and title["needed"] == count_of(counts, stat)]


def items_won(counts, stat):
    """The things to put on that the last one of a stat unlocked"""
    return [
        item["name"]
        for item in ITEMS.values()
        for way, other in ((item, item.get("also")), (item.get("also"), item))
        if way and way["stat"] in adds_to(stat) and way["needed"] == count_of(counts, way["stat"]) == count_of(counts, stat)
        if not other or count_of(counts, other["stat"]) < other["needed"]  # Or they had it already.
    ]


def god_capes_won(counts, stat):
    """The capes in GOD_CAPES that the last one of a stat unlocked"""
    return [
        name
        for name, cape in GOD_CAPES.items()
        if cape["needed"].get(stat) == count_of(counts, stat) and all(count_of(counts, other) >= n for other, n in cape["needed"].items())
    ]


def won_by_task(counts, skill):
    """What else the last task of a skill unlocked, apart from the capes that add() gives"""
    won = god_capes_won(counts, skill) + items_won(counts, skill)
    weapons = [ITEMS[key]["name"] for key in QUEST_WEAPONS]
    return won + (["Quest Cape"] if may_wear(counts, QUEST_CAPE) and any(name in weapons for name in won) else [])


def achieve(counts, stat):
    """Counts one more of a stat. Gives the names of what that unlocked."""
    at = index_of(stat)
    had = may_wear(counts, QUEST_CAPE)
    counts[at] += 1
    capes = ["Fire Cape"] if stat == "wins" and counts[at] == WINS_FOR_CAPE else []
    won = items_won(counts, stat)
    capes += god_capes_won(counts, stat)
    return capes + won + titles_won(counts, stat) + (["Quest Cape"] if may_wear(counts, QUEST_CAPE) and not had else [])


def code_unlocks(code):
    """What a code unlocks: "everything", "claws", "megas", "greataxe", "diaries", "goblin" or None.

    Or "reset", which does the opposite.


    Slow on purpose, against guessing, so call it from another thread.
    """
    if not isinstance(code, str) or len(code) > 50:
        return None
    typed = " ".join(code.lower().split()).encode("utf-8", "replace")
    for what, secret in (("everything", ADMIN_CODE), ("claws", CLAWS_CODE), ("megas", MEGAS_CODE), ("greataxe", AXE_CODE), ("diaries", CAPES_CODE), ("goblin", GOBLIN_CODE), ("reset", RESET_CODE)):
        salt, expected = map(bytes.fromhex, secret)
        if hmac.compare_digest(hashlib.scrypt(typed, salt=salt, n=2**14, r=8, p=1, dklen=32), expected):
            return what
    return None


def unlock(counts, what):
    """What a code said it unlocks"""
    if what == "everything":
        return unlock_all(counts)
    for stat in {"claws": ["secret"], "megas": ["megas"], "greataxe": ["barrows", "spoon"], "diaries": ["diaries"], "goblin": ["goblin"]}[what]:
        at = WINS + STATS.index(stat)
        counts[at] = max(1, counts[at])


def unlock_all(counts):
    """Raises every count to what its rewards take, and leaves higher ones alone."""
    needed = []
    for stat in (*SKILLS, *STATS):
        takes = [thing["needed"] for thing in (*ITEMS.values(), *TITLES.values(), *EMOTES.values()) if thing["stat"] in adds_to(stat)]
        takes += [cape["needed"][stat] for cape in GOD_CAPES.values() if stat in cape["needed"]]
        takes += [TASKS_FOR_CAPE] if stat in SKILLS else {"wins": [WINS_FOR_CAPE], "diaries": [1]}.get(stat, [])
        needed.append(max(takes, default=0))
    counts[:] = [max(pair) for pair in zip(counts, needed)]


def may_wear(counts, cape):
    """Whether someone has earned a cape, by its number. 0 is none."""
    if cape == MAX_CAPE:
        return min(counts[:WINS]) >= TASKS_FOR_CAPE
    if cape == FIRE_CAPE:
        return counts[WINS] >= WINS_FOR_CAPE
    if cape == QUEST_CAPE:
        return all(may_wield(counts, "weapon", key) for key in QUEST_WEAPONS)
    if cape > QUEST_CAPE:
        return all(count_of(counts, stat) >= n for stat, n in list(GOD_CAPES.values())[cape - QUEST_CAPE - 1]["needed"].items())
    if cape == ACHIEVEMENT_CAPE:
        return counts[WINS + STATS.index("diaries")] > 0
    return cape == 0 or counts[cape - 1] >= TASKS_FOR_CAPE


def may_wield(counts, slot, item):
    """Whether something is for that slot, and earned. None is always fine."""
    if slot == "cape":
        return type(item) is int and 0 <= item <= LAST_CAPE and may_wear(counts, item)
    if item is None:
        return slot in ("weapon", "shield", "hat", "neck", "body", "gloves", "boots", "title")
    if slot == "title":
        title = TITLES.get(item) if type(item) is str else None
        return bool(title) and count_of(counts, title["stat"]) >= title["needed"]
    kind = ITEMS.get(item) if type(item) is str else None
    return bool(kind) and kind["slot"] == slot and any(count_of(counts, way["stat"]) >= way["needed"] for way in (kind, kind.get("also")) if way)


def bare():
    return {"weapon": None, "shield": None, "hat": None, "neck": None, "body": None, "gloves": None, "boots": None, "cape": 0, "title": None}


def wield(gear, slot, item):
    """What someone has on after putting on one more thing, which may take both hands."""
    gear = {**gear, slot: item}
    if gear["shield"] and ITEMS.get(gear["weapon"], {}).get("twoHanded"):
        gear["shield" if slot == "weapon" else "weapon"] = None
    return gear


def allowed_gear(counts, asked):
    """As much of the gear a browser remembers as its owner has earned."""
    gear = bare()
    for slot in gear:
        if isinstance(asked, dict) and slot in asked and may_wield(counts, slot, asked[slot]):
            gear = wield(gear, slot, asked[slot])
    return gear
