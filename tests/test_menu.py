import functools
import http.server
import json
import subprocess
import tempfile
import threading
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class Menu(unittest.TestCase):
    def test_installed_menu(self):
        handler = functools.partial(http.server.SimpleHTTPRequestHandler,
                                    directory=str(ROOT / "examples"))
        with tempfile.TemporaryDirectory() as tmp, http.server.ThreadingHTTPServer(
                ("127.0.0.1", 0), handler) as server:
            project = Path(tmp)
            subprocess.run(["sh", ROOT / "install.sh", project], check=True)
            threading.Thread(target=server.serve_forever, daemon=True).start()
            try:
                cmd = ["node", project / ".agents/skills/rf-ios-compat/scripts/check.mjs",
                       f"http://127.0.0.1:{server.server_port}/menu.html",
                       "--tap", ".nav-toggle", "--target", "#menu", "--items", "a",
                       "--count", "6", "--max-height", "200", "--max-item-height", "48",
                       "--close", "toggle", "--theme", "both", "--out", tmp]
                subprocess.run(cmd, cwd=ROOT, check=True, timeout=180)
                report, = project.glob("ios-compat-*/report.json")
                data = json.loads(report.read_text())
                self.assertTrue(data["passed"])
                self.assertEqual(len(data["results"]), 12)
                for row in data["results"]:
                    self.assertEqual(len(row["items"]), 6)
                    for state in ("before", "after", "scroll", "closed"):
                        self.assertTrue((report.parent / f"{row['id']}-{state}.png").is_file())
            finally:
                server.shutdown()
