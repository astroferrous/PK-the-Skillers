"""How many tasks of each skill someone has finished, their wins as a PKer, and
the capes that earns.

Nothing is stored here. Each player's browser keeps their own counts, signed so
that the server can tell if they were made up.
"""

import hashlib
import hmac
import logging
import os
import secrets

# In the order of the capes in static/characters.js, after "None"
SKILLS = [
    "attack", "strength", "defence", "ranged", "prayer", "magic", "runecraft", "hitpoints", "crafting", "mining",
    "smithing", "fishing", "cooking", "firemaking", "woodcutting", "agility", "herblore", "thieving", "fletching",
    "slayer", "farming", "construction", "hunter", "sailing",
]  # fmt: skip
SKILL_OF = {"herbs": "farming", "potion": "herblore"}  # The activities not named after their skill
TASKS_FOR_CAPE = 3
WINS_FOR_CAPE = 1  # As a PKer. Those are counted after the skills.
MAX_CAPE = len(SKILLS) + 1
# A salt and hash of the admin code, which unlocks every cape. The code itself is
# not written down anywhere here, as anyone can read this. Capitals don't matter.
ADMIN_CODE = ("a402a3424bce34a0d4ab114904549618", "ba8267555f342eb042d3bc0020dd451ebdf34f8579f868eca7be644819d9163b")
FIRE_CAPE = MAX_CAPE + 1

ON_RENDER = os.environ.get("RENDER") == "true"
# Changing the key wipes out everybody's progress. Render makes it, as set out
# in render.yaml. Anywhere else, cheating only fools yourself.
KEY = os.environ.get("PROGRESS_KEY") or (secrets.token_hex() if ON_RENDER else "only for testing")
if ON_RENDER and "PROGRESS_KEY" not in os.environ:
    logging.warning("PROGRESS_KEY is not set, so progress will be lost at the next restart.")
KEPT = not ON_RENDER or "PROGRESS_KEY" in os.environ


def none():
    return [0] * (len(SKILLS) + 1)


def _signature(text):
    return hmac.new(KEY.encode(), text.encode(), hashlib.sha256).hexdigest()[:32]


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
        earned = [skill] + (["max"] if min(counts[:-1]) >= TASKS_FOR_CAPE else [])
    return skill, earned


def add_win(counts):
    """Counts one more win as a PKer. True if it earned the Fire Cape."""
    counts[-1] += 1
    return counts[-1] == WINS_FOR_CAPE


def is_admin_code(code):
    """Slow on purpose, against guessing, so call it from another thread."""
    if not isinstance(code, str) or len(code) > 50:
        return False
    salt, expected = map(bytes.fromhex, ADMIN_CODE)
    found = hashlib.scrypt(code.strip().lower().encode("utf-8", "replace"), salt=salt, n=2**14, r=8, p=1, dklen=32)
    return hmac.compare_digest(found, expected)


def unlock_all(counts):
    """Raises every count to what its cape takes, and leaves higher ones alone."""
    needed = [TASKS_FOR_CAPE] * len(SKILLS) + [WINS_FOR_CAPE]
    counts[:] = [max(pair) for pair in zip(counts, needed)]


def may_wear(counts, cape):
    """Whether someone has earned a cape, by its number in the outfit. 0 is none."""
    if cape == MAX_CAPE:
        return min(counts[:-1]) >= TASKS_FOR_CAPE
    if cape == FIRE_CAPE:
        return counts[-1] >= WINS_FOR_CAPE
    return cape == 0 or counts[cape - 1] >= TASKS_FOR_CAPE
