"""Checks the premium features: checking sequence, desktop app frame, quick search."""
import pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / "dist" / "index.html").resolve().as_uri()
fails = []
fail = fails.append


def open_page(b, w, h, reduced=True, version=None):
    pg = b.new_page(viewport={"width": w, "height": h})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.set_default_timeout(4000)
    pg.emulate_media(reduced_motion="reduce" if reduced else "no-preference")
    pg.goto(PAGE)
    pg.wait_for_selector("[data-screen]")
    if version:
        pg.click(f'#version-switch [data-version="{version}"]')
    return pg, errs


def screen(pg):
    return pg.get_attribute("#screen", "data-screen")


def to(pg, target):
    for _ in range(20):
        if screen(pg) == target:
            return
        pg.click("#next")
        pg.wait_for_timeout(30)


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
        errors = []

        # 1. Checking sequence, motion on.
        pg, errs = open_page(b, 1280, 860, reduced=False, version="ed")
        to(pg, "s8")
        if not pg.evaluate("document.querySelector('#screen .body').classList.contains('checking')"):
            fail("checking: sequence did not start on first opening the Thread")
        steps = pg.locator(".checkrun .step").all_inner_texts()
        if [s.strip() for s in steps] != ["Reading 29 reports and 5 records", "Checking quotes and numbers against the sources", "5 claims traced to their sources"]:
            fail(f"checking: steps {steps}")
        pg.wait_for_timeout(2600)
        if pg.evaluate("document.querySelector('#screen .body').classList.contains('checking')"):
            fail("checking: sequence did not finish")
        if "5 claims traced to their sources" not in pg.inner_text(".check-sum"):
            fail("checking: summary line missing after finishing")
        if not pg.locator(".sec").first.is_visible():
            fail("checking: claims hidden after finishing")
        pg.click("#back")
        pg.click("#next")
        if pg.evaluate("document.querySelector('#screen .body').classList.contains('checking')"):
            fail("checking: replayed on a second visit")
        errors += errs
        pg.close()
        pg, errs = open_page(b, 390, 844, reduced=False, version="general")
        to(pg, "s8")
        pg.click(".checkrun [data-skip]")
        if pg.evaluate("document.querySelector('#screen .body').classList.contains('checking')"):
            fail("checking: Skip did not finish the sequence")
        if "claims traced to their sources" not in pg.inner_text(".check-sum"):
            fail("checking: summary missing after Skip")
        errors += errs
        pg.close()
        pg, errs = open_page(b, 1280, 860, reduced=True, version="energy")
        to(pg, "s8")
        if pg.evaluate("document.querySelector('#screen .body').classList.contains('checking')") or not pg.is_visible(".check-sum"):
            fail("checking: reduced motion should show the summary straight away")
        errors += errs
        pg.close()

        # 2. Desktop app frame.
        pg, errs = open_page(b, 1280, 860, version="ed")
        to(pg, "s7")
        if not pg.is_visible(".sidebar"):
            fail("frame: sidebar hidden on desktop")
        labels = [t.strip() for t in pg.locator(".sidebar .nav-item .lbl").all_inner_texts()]
        if labels != ["Dashboard", "Threads", "Plans", "Results", "Records and reports", "Trace", "Setup"]:
            fail(f"frame: sidebar items {labels}")
        if pg.get_attribute('.sidebar [aria-current="page"]', "data-item") != "dashboard":
            fail("frame: Dashboard not marked current on s7")
        if "Lakeview Hospital" in pg.inner_text("#screen .bar"):
            fail("frame: program name repeated in the title bar on desktop")
        if pg.inner_text('.sidebar [data-item="threads"] .badge').strip() != "1":
            fail("frame: Threads badge should count Threads (1)")
        pg.click('.sidebar [data-item="plans"]')
        if screen(pg) != "s11":
            fail(f"frame: Plans went to {screen(pg)}")
        pg.click('.sidebar [data-item="trace"]', force=True)
        if screen(pg) != "s11" or pg.get_attribute('.sidebar [data-item="trace"]', "aria-disabled") != "true":
            fail("frame: Trace should be disabled and not navigate")
        to(pg, "s13")
        if pg.get_attribute('.sidebar [aria-current="page"]', "data-item") != "results":
            fail("frame: Results not current on s13")
        pg.click(".sidebar .prog")
        pg.click('.prog-list [data-version="energy"]')
        if pg.get_attribute('#version-switch [data-version="energy"]', "aria-pressed") != "true" or screen(pg) != "s13":
            fail("frame: program switcher did not change version in place")
        errors += errs
        pg.close()
        for w, target in ((1100, "s8"), (1100, "s11")):
            pg, errs = open_page(b, w, 860, version="ed")
            to(pg, target)
            if pg.evaluate("document.documentElement.scrollWidth") > w + 1:
                fail(f"frame@{w} {target}: sideways scroll")
            errors += errs
            pg.close()
        pg, errs = open_page(b, 390, 844)
        to(pg, "s7")
        if pg.is_visible(".sidebar"):
            fail("frame: sidebar should be hidden on phones")
        errors += errs
        pg.close()

        # 3. Quick search.
        pg, errs = open_page(b, 1280, 860, version="ed")
        pg.keyboard.press("Control+k")
        if not pg.is_visible("#cmdk") or pg.evaluate("document.activeElement.id") != "cmdk-input":
            fail("search: Ctrl+K did not open with focus in the box")
        pg.keyboard.type("calib")
        look = pg.evaluate("""(() => { const k = document.querySelector('.cmdk-item .ckind'), i = document.querySelector('#cmdk-input'); return [k ? getComputedStyle(k).borderTopWidth : 'missing', getComputedStyle(i).boxShadow, getComputedStyle(i).borderTopWidth]; })()""")
        if look[0] != "0px" or look[1] != "none" or look[2] != "0px":
            fail(f"search: stray lines or focus ring in the panel {look}")
        first = pg.locator(".cmdk-item").first.inner_text()
        if "Calibration" not in first:
            fail(f"search: first result for 'calib' is {first!r}")
        pg.keyboard.press("Enter")
        if screen(pg) != "s12" or pg.is_visible("#cmdk"):
            fail("search: Enter did not go to Calibration and close")
        pg.click("#search-btn")
        pg.keyboard.press("Escape")
        if pg.is_visible("#cmdk") or pg.evaluate("document.activeElement.id") != "search-btn":
            fail("search: Escape did not close and return focus")
        pg.click("#search-btn")
        pg.keyboard.type("R-5")
        if "R-5" not in pg.locator(".cmdk-item").first.inner_text():
            fail("search: record R-5 not found")
        pg.keyboard.press("Enter")
        if screen(pg) != "s8" or pg.locator('.rec[data-rec="R-5"].hl').count() != 1:
            fail("search: record result did not open the Thread with the record highlighted")
        pg.click("#search-btn")
        pg.keyboard.type("plan")
        pg.keyboard.press("ArrowDown")
        if pg.get_attribute(".cmdk-item >> nth=1", "aria-selected") != "true":
            fail("search: ArrowDown did not move the selection")
        pg.fill("#cmdk-input", "zzzz")
        if "No matches" not in pg.inner_text("#cmdk"):
            fail("search: no empty state")
        pg.keyboard.press("Escape")
        errors += errs
        pg.close()
        pg, errs = open_page(b, 390, 844)
        pg.click("#search-btn")
        box = pg.locator("#cmdk .cmdk-panel").bounding_box()
        if not box or box["width"] < 380:
            fail("search: should fill the phone screen")
        if pg.evaluate("document.documentElement.scrollWidth") > 391:
            fail("search: sideways scroll on phone")
        errors += errs
        pg.close()
        # Review fixes.
        pg, errs = open_page(b, 390, 844, version="ed")
        pg.click("#search-btn")
        if not pg.is_visible("#cmdk-close"):
            fail("review: no visible way to close search on a phone")
        else:
            pg.click("#cmdk-close")
            if pg.is_visible("#cmdk"):
                fail("review: close button did not close search")
        to(pg, "s7")
        h = pg.evaluate("document.querySelector('#screen .bar').getBoundingClientRect().height")
        if h > 97:
            fail(f"review: phone title bar grew to {h:.0f}px (search on its own line)")
        sb = pg.locator("#search-btn").bounding_box()
        if sb["width"] < 40 or sb["height"] < 40:
            fail(f"review: phone search button too small {sb['width']:.0f}x{sb['height']:.0f}")
        errors += errs
        pg.close()
        pg, errs = open_page(b, 1280, 860, reduced=False, version="ed")
        to(pg, "s8")
        pg.wait_for_timeout(700)
        pg.click(".sidebar .prog")
        cls = pg.get_attribute('.checkrun .step[data-step="0"]', "class") or ""
        if "done" not in cls:
            fail("review: opening the program switcher restarted the checking sequence")
        pg.keyboard.press("Escape")
        if pg.is_visible(".prog-list"):
            fail("review: Escape did not close the program switcher")
        pg.click(".sidebar .prog")
        pg.mouse.click(700, 840 - 300)
        if pg.is_visible(".prog-list"):
            fail("review: outside click did not close the program switcher")
        pg.click(".sidebar .prog")
        pg.click("#next")
        if pg.is_visible(".prog-list"):
            fail("review: program switcher stayed open on the next screen")
        pg.wait_for_timeout(1800)
        if pg.inner_text('.sidebar [data-item="threads"] .badge').strip() != "1":
            fail("review: Threads badge should count Threads (1)")
        if "In the full app" in pg.inner_text("body") or "Not in this concept" not in pg.inner_text(".sidebar"):
            fail("review: Trace label should not imply a finished product")
        pg.click('.sidebar [data-item="threads"]')
        st = pg.locator('.sidebar [data-item="setup"]').bounding_box()
        if st["y"] + st["height"] > 800:
            fail(f"review: Setup in sidebar below the fold ({st['y'] + st['height']:.0f})")
        errors += errs
        pg.close()
        pg, errs = open_page(b, 1280, 860, version="ed")
        pg.click("#search-btn")
        labels = [t.strip().split("\n")[0] for t in pg.locator(".cmdk-item .ct").all_inner_texts()]
        if len(labels) != len(set(labels)):
            fail(f"review: duplicate results in the default list {labels}")
        pg.fill("#cmdk-input", "plans")
        if pg.locator(".cmdk-item .ct").first.inner_text().strip() != "Plans":
            fail("review: search does not find the Plans section")
        pg.keyboard.press("Enter")
        if screen(pg) != "s11":
            fail("review: Plans result did not open Plans")
        pg.click("#search-btn")
        pg.fill("#cmdk-input", "R-4")
        pg.keyboard.press("Enter")
        pg.wait_for_timeout(400)
        r = pg.locator('.rec[data-rec="R-4"]').bounding_box()
        if not r or r["y"] < 0 or r["y"] + 40 > 860:
            fail("review: highlighted record is off screen after a record result")
        errors += errs
        pg.close()
        b.close()

    for e in errors:
        fail(f"console error: {e}")
    if fails:
        print("FAIL\n" + "\n".join(fails))
        sys.exit(1)
    print("PASS premium: checking sequence, app frame, quick search")


if __name__ == "__main__":
    main()
