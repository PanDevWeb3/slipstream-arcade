"""Geometry checks for every baked course. Run with python -m unittest discover -s tests."""
import unittest
from itertools import combinations
from math import hypot

from tools.pacer import pace
from tools.courses import DECK_SIZE, all_courses, course, point_at, valid_bank


class Courses(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.days = all_courses()

    def test_rotation(self):
        self.assertEqual(DECK_SIZE, len(self.days))
        self.assertEqual(self.days[-1], course(DECK_SIZE - 1))
        self.assertEqual(len(set(map(str, self.days))), DECK_SIZE)

    def test_trick_shots_solvable(self):
        for shots, _, __ in self.days:
            for shot in shots:
                self.assertTrue(valid_bank(shot))
                x, y, a, b, crystals = shot
                dx = x - a if a in (0, 1) else a - x
                dy = y - b if b in (0, 1) else b - y
                for i, j in crystals:
                    self.assertLess(abs((i - a) * dy - (j - b) * dx), 0.0002)
                    self.assertGreater((i - a) * dx + (j - b) * dy, 0)

    def test_one_pixel_rail_error(self):
        # Verify that the solution still works when a mouse rounds its
        # position on a small phone or landscape monitor to the next pixel.
        for width, height in [(900, 459), (281, 380)]:
            for shots, _, __ in self.days:
                for x, y, a, b, crystals in shots:
                    vertical = a in (0, 1)
                    for offset in (-1, 1):
                        rx = a * width + (0 if vertical else offset)
                        ry = b * height + (offset if vertical else 0)
                        dx = rx - x * width
                        dy = ry - y * height
                        if vertical:
                            dx = -dx
                        else:
                            dy = -dy
                        radius = min(width, height) * 0.053
                        for i, j in crystals:
                            gap = abs((i * width - rx) * dy - (j * height - ry) * dx)
                            self.assertLess(gap / hypot(dx, dy), radius)

    def test_gate_speed(self):
        for _, rings, __ in self.days:
            self.assertLess(rings[-1][0], 29.9)
            for (t1, y1, _), (t2, y2, _) in zip(rings, rings[1:]):
                self.assertGreater(t2 - t1, 0.8)
                self.assertLess(abs(y2 - y1) / (t2 - t1), 0.40)

    def test_idle_rider_cannot_score(self):
        for _, rings, __ in self.days:
            for _, y, radius in rings:
                self.assertGreater(y - radius, 0.055)
                self.assertLess(y + radius, 0.945)

    def test_coach_inputs(self):
        for deck in self.days:
            bank, flight, hunt, score = pace(deck)
            self.assertLess(abs(score - 2050), 250)
            self.assertEqual(9, len(bank))
            self.assertEqual(8, len(hunt))
            for tape in (bank, flight, hunt):
                ticks = [event[0] for event in tape]
                self.assertEqual(sorted(set(ticks)), ticks)
                self.assertLess(ticks[-1], 3600)

    def test_no_hidden_drone_swaps(self):
        for _, __, hunts in self.days:
            for n, hot, steps in hunts:
                self.assertIn(hot, range(n))
                for step in steps:
                    self.assertEqual(sorted(step[0]), list(range(n)))
                    for k in range(41):
                        positions = [point_at(n, step, i, k / 40) for i in range(n)]
                        for (x, y), (a, b) in combinations(positions, 2):
                            self.assertGreater(hypot(x - a, y - b), 0.125)
