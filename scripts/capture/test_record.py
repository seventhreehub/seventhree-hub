import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import record


def node(text, top):
    return (f'<node package="{record.APP}" enabled="true" text="{text}" '
            f'bounds="[0,{top}][80,{top+40}]" />')


def hierarchy(*nodes):
    return ('<hierarchy>' + ''.join(nodes) + '</hierarchy>').encode()


class ReadinessTests(unittest.TestCase):
    def check_screen(self, step, snapshots):
        with patch.object(record, "shell", return_value=b"UI hierarchy dumped to: /sdcard/state.xml"), \
             patch.object(record, "adb", side_effect=snapshots):
            return record.wait_for_screen(*step[:3], timeout=1)

    def test_country_omits_the_matching_header(self):
        snapshot = hierarchy(node("Le Fevre", 40), node("← Back to Countries", 200),
                             node("Le Fevre", 320))
        self.assertEqual(self.check_screen(record.STEPS[1], [snapshot]), (40, 340))

    def test_announcements_waits_for_club_screen_and_accepts_pending_suffix(self):
        other_screen = hierarchy(node("Announcements", 320))
        ready = hierarchy(node("← Back to Australia", 200), node("Announcements · 1 pending", 410))
        self.assertEqual(self.check_screen(record.STEPS[2], [other_screen, ready]), (40, 430))

    def test_ambiguous_target_times_out_without_private_text(self):
        snapshot = hierarchy(node("← Back to Australia", 200), node("Announcements", 410),
                             node("Announcements", 510), node("Fictional name", 600))
        with tempfile.TemporaryDirectory() as folder:
            with patch.object(record, "EVIDENCE", Path(folder)), \
                 patch.object(record, "shell", return_value=b"UI hierarchy dumped to: /sdcard/state.xml"), \
                 patch.object(record, "adb", return_value=snapshot):
                with self.assertRaisesRegex(RuntimeError, "club"):
                    record.wait_for_screen(*record.STEPS[2][:3], timeout=0.1)
            diagnostic = (Path(folder) / "screen-readiness.json").read_text()
            self.assertIn('"matches": 2', diagnostic)
            self.assertNotIn("Fictional name", diagnostic)


if __name__ == "__main__":
    unittest.main()
