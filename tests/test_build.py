import json
import re
import unittest

from tools.build import compile_game


class OfflineBundle(unittest.TestCase):
    def test_build(self):
        html = compile_game()
        self.assertNotIn("@file(", html)
        self.assertNotIn("@SCRIPTS@", html)
        self.assertNotIn("@DEMO@", html)
        self.assertEqual(json.loads(re.search(r"const DEMO_CARD = (.*);", html)[1])["game"], 1)
        self.assertIn("SIL OPEN FONT LICENSE", html.upper())
        self.assertIn("MIT License", html)
        self.assertNotRegex(html, r'''(?i)(?:src|href)=["']https?://''')
        self.assertEqual(html.count("data:font/woff2;base64,"), 3)
        self.assertEqual(html.count("data:audio/mpeg;base64,"), 1)
        self.assertEqual(html.count("data:image/webp;base64,"), 6)
        self.assertLess(len(html.encode()), 4 * 1024 * 1024)
        decks = json.loads(re.search(r"const DECKS = (.*);", html)[1])
        self.assertEqual(32, len(decks))
        self.assertTrue(all(len(day) == 4 for day in decks))
