"""Build an explicitly labelled, unranked CPU opponent for the first visitor.

The browser runs the resulting inputs through the human scoring logic. The
easiest way to tune this rival is to change the target score in flight_tape
or the number of racks in bank_tape, then run the production replay tests.
"""
from math import atan2

RATE = 120
TICKS = 30 * RATE


def bank_tape(racks):
    events = []
    for i, (x, y, a, b, _) in enumerate(racks[:9]):
        angle = atan2((b - y) * 510, (a - x) * 1000)
        events.append([174 + 395 * i, round(angle, 5)])
    return events


def trial(gates, reaction: int, anticipation: int):
    """Fly a simple altitude controller and evaluate its input trace."""
    y, velocity = 0.5, 0.0
    holding = False
    events = []
    index, streak, score = 0, 0, 0
    for tick in range(TICKS):
        if index >= len(gates):
            break
        if tick % reaction == 0:
            target = index
            if target < len(gates) - 1 and gates[index][0] * RATE - tick < anticipation:
                target += 1
            lift = y + 0.08 * velocity > gates[target][1]
            if holding != lift:
                holding = lift
                events.append([tick, int(lift)])
        velocity += ((-0.61 if holding else 0.61) - velocity) * 0.069
        y += velocity / RATE
        if not 0.055 <= y <= 0.945:
            velocity = 0
            y = min(max(y, 0.055), 0.945)
        t, altitude, radius = gates[index]
        if tick + 1 == int(t * RATE + 0.5):
            gap = abs(y - altitude)
            if gap <= radius:
                streak += 1
                score += 100 + 55 * (gap < radius * 0.37) + min(streak * 5, 50)
            else:
                streak = 0
            index += 1
    return score, events


def flight_tape(gates):
    # Select a control policy, never assign the score directly. An ordinary
    # first-timer should see a rival who can miss as well as hit rings.
    target = 2050
    options = (trial(gates, delay, look) for delay in range(18, 120, 4) for look in (0, 15, 32, 48))
    return min(options, key=lambda o: abs(o[0] - target))


def hunt_tape(waves):
    events = []
    for i, (n, hot, moves) in enumerate(waves):
        for lanes, _ in moves:
            hot = lanes[hot]
        pick = hot if i in (0, 1, 3, 6) else (hot + 1) % n
        events.append([i * 450 + 316 + (i * 31) % 62, pick])
    return events


def pace(deck):
    racks, gates, waves = deck
    points, pilot = flight_tape(gates)
    return [bank_tape(racks), pilot, hunt_tape(waves), points]
