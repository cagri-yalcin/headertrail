"""Open the page in a real browser and check what tests in Node cannot see.

    pip install playwright && playwright install chromium
    python3 scripts/browser_check.py [screenshot-directory]
"""

from __future__ import annotations

import functools
import os
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
out = Path(sys.argv[1]) if len(sys.argv) > 1 else None


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args: object) -> None:
        pass


server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT / "site"))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}/"

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None)
    for name, width, height, locale in [("desktop", 1440, 1000, "en-US"), ("phone", 390, 844, "tr-TR")]:
        page = browser.new_context(viewport={"width": width, "height": height}, locale=locale).new_page()
        problems: list[str] = []
        requests: list[str] = []
        page.on("pageerror", lambda e: problems.append(str(e)))
        page.on("console", lambda m: problems.append(m.text) if m.type in ("error", "warning") else None)
        page.on("request", lambda r: requests.append(r.url))
        page.goto(base, wait_until="networkidle")
        assert page.locator("html").get_attribute("lang") == locale[:2]
        assert page.locator(".verdict.suspicious").count() == 1
        assert page.locator(".boundary").count() == 1
        assert page.evaluate("document.fonts.check('16px Archivo')")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "sideways scroll"
        if out:
            page.screenshot(path=out / f"{name}.png", full_page=True)

        loaded = len(requests)
        for sample, verdict in [("forged", "no-checks"), ("newsletter", "proven"), ("spoofed", "suspicious")]:
            page.click(f"[data-sample={sample}]")
            assert page.locator(f".verdict.{verdict}").count() == 1, sample
        page.click("#language")
        page.click("#clear")
        assert page.locator(".verdict.empty").count() == 1
        # A header is attacker-written: markup in it must stay text.
        page.fill("#input", "From: \"<img src=x onerror=alert(1)>\" <a@b.example>\nSubject: <script>alert(1)</script>\n")
        page.wait_for_selector(".verdict.no-checks")
        assert "<script>alert(1)</script>" in page.inner_text("#report")
        assert page.locator("#report img, #report script").count() == 0
        page.fill("#input", "From: a@" + "x" * 300 + ".example\n")
        page.wait_for_timeout(300)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "long word"
        assert len(requests) == loaded, f"requests after load: {requests[loaded:]}"
        assert all(u.startswith((base, "data:")) for u in requests), requests
        # The policy, not only our own restraint, keeps the text in the tab.
        blocked = page.evaluate("fetch('/x').then(() => false, () => true)")
        assert blocked
        assert [x for x in problems if "Content Security Policy" not in x and "fetch" not in x] == [], problems
        print(f"{name}: ok ({loaded} files loaded, nothing sent afterwards)")
    browser.close()
server.shutdown()
