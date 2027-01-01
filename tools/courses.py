"""Bake replayable, solvable event courses before the browser starts.

All distances are in fractions of the inner playfield. Reflections commute
with independent scaling of x and y on axis-aligned walls. This lets us use
the same bank targets on a landscape monitor and a portrait phone.
"""
from itertools import combinations
from math import hypot, pi, sin
from random import Random

DECK_SIZE = 32
WALLS = ("west", "north", "east", "south")


def bank_candidate(rng: Random, number: int):
    """Unfold the second leg of a one-bank shot to place its crystals."""
    wall = rng.choice(WALLS[:3] if number < 3 else WALLS)
    u = round(rng.uniform(0.22, 0.78), 3)
    x = 0.5 if number < 2 else round(rng.uniform(0.34, 0.66), 3)
    y = 0.73 if number < 2 else round(rng.uniform(0.35, 0.73), 3)
    a, b = {"west": (0, u), "north": (u, 0), "east": (1, u), "south": (u, 1)}[wall]
    dx, dy = (x - a if a in (0, 1) else a - x), (y - b if b in (0, 1) else b - y)
    bounds = []
    for p, v in ((a, dx), (b, dy)):
        if abs(v) > 1e-8:
            bounds.append(((1 if v > 0 else 0) - p) / v)
    distance = min(bounds)
    offsets = (0.30, 0.61) if number < 3 or number % 3 else (0.21, 0.475, 0.74)
    targets = [(round(a + t * distance * dx, 4), round(b + t * distance * dy, 4))
               for t in offsets]
    return [x, y, a, b, targets]


def valid_bank(candidate):
    x, y, a, b, targets = candidate
    if hypot(a - x, b - y) < 0.30:
        return False
    # Keep a comfortable margin around the launcher and the rails.
    if any(min(i, j, 1 - i, 1 - j) < 0.1 or hypot(x - i, y - j) < 0.21
           for i, j in targets):
        return False
    return all(hypot(i - k, j - m) > 0.19
               for (i, j), (k, m) in combinations(targets, 2))


def bank(rng: Random):
    boards = []
    while len(boards) < 48:
        candidate = bank_candidate(rng, len(boards))
        if not valid_bank(candidate):
            continue
        if boards and hypot(boards[-1][2] - candidate[2], boards[-1][3] - candidate[3]) < 0.4:
            continue
        boards.append(candidate)
    return boards


def flight(rng: Random):
    """A full-throttle path is always faster than the steepest ring pair."""
    gates = []
    y = 0.50
    for i in range(26):
        t = round(1.95 + i * 1.32 - i * i * 0.0091, 3)
        max_step = 0.18 if i < 4 else (0.28 if i < 15 else 0.32)
        if i == 0:
            y = 0.45
        else:
            choices = [k for k in range(24, 77, 2) if 0.09 < abs(k / 100 - y) <= max_step + 1e-6]
            y = rng.choice(choices) / 100
        gates.append([t, y, round(0.165 - i * 0.002, 3)])
    return gates


def shuffle_step(rng: Random, n: int, hot: int, last: int, index: int):
    """Generate disjoint two- and three-lane passes and vertical offsets."""
    lanes = list(range(n))
    heights = [0] * n
    # A cycle lifts the long move over the two short moves.
    if index >= 2 and rng.random() < 0.48:
        base = min(n - 3, max(0, hot - rng.randrange(3)))
        shift = rng.choice((1, 2))
        block = lanes[base:base + 3]
        lanes[base:base + 3] = block[shift:] + block[:shift]
        for k in block:
            heights[k] = 1 if lanes[k] > k else -1
    sign = rng.choice((-1, 1))
    ids = list(range(n - 1))
    rng.shuffle(ids)
    for k in ids:
        if heights[k] or heights[k + 1]:
            continue
        lanes[k], lanes[k + 1] = k + 1, k
        heights[k], heights[k + 1] = sign, -sign
        sign = -sign
    if (last == hot == lanes[hot]) or (n > 3 and lanes[hot] == last and rng.random() < 0.45):
        return None
    return [lanes, heights]


def hunt(rng: Random):
    waves = []
    for wave, (n, passes) in enumerate([(3, 2), (3, 2), (4, 2), (4, 3),
                                        (5, 3), (5, 3), (6, 3), (6, 4)]):
        start = hot = rng.randrange(n)
        last = -1
        moves = []
        while len(moves) < passes:
            step = shuffle_step(rng, n, hot, last, wave)
            if step is None:
                continue
            last, hot = hot, step[0][hot]
            moves.append(step)
        waves.append([n, start, moves])
    return waves


def point_at(n: int, move, lane: int, progress: float):
    mapping, heights = move
    gap = 0.78 / (n - 1)
    return (0.11 + (lane + (mapping[lane] - lane) * progress) * gap,
            0.51 + 0.17 * sin(progress * pi) * heights[lane])


def course(day_index: int):
    rng = Random(120573 + day_index * 97)
    return [bank(rng), flight(rng), hunt(rng)]


def all_courses():
    return [course(i) for i in range(DECK_SIZE)]
