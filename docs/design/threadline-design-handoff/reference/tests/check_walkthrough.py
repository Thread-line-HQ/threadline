"""Clicks through every screen of the built walkthrough (Task 3)."""
import pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / "dist" / "index.html").resolve()
SHOTS = ROOT / "dist" / "shots"
VERSIONS = ["general", "ed", "energy"]
WIDTHS = [(1280, 860), (390, 844)]
SHOT_AT = {1, 6, 8, 11, 12, 14}
fails = []


def fail(msg):
    fails.append(msg)


def open_page(b, w, h, reduced=True):
    pg = b.new_page(viewport={"width": w, "height": h})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    if reduced:
        pg.emulate_media(reduced_motion="reduce")
    pg.goto(PAGE.as_uri())
    pg.wait_for_selector("[data-screen]")
    return pg, errs


def screen(pg):
    return pg.get_attribute("#screen", "data-screen")


def check_screen(pg, tag, i, version, w):
    if screen(pg) != f"s{i}":
        fail(f"{tag}: expected s{i}, got {screen(pg)}")
    if not pg.is_visible(".concept-label"):
        fail(f"{tag} s{i}: concept label hidden")
    text = pg.inner_text("body")
    for bad in ("undefined", "NaN", "null", "—", "[object", "Your move", "You decide", "yours to edit", "view is wanted", "not rewritten by AI", "decisions stay with"):
        if bad in text:
            fail(f"{tag} s{i}: page shows '{bad}'")
    if version == "energy" and i >= 13 and "Shown with General content" not in text:
        fail(f"{tag} s{i}: missing General fallback line")
    if version == "energy" and i <= 12 and "Shown with General content" in text:
        fail(f"{tag} s{i}: fallback line shown too early")
    if pg.evaluate("document.querySelector('#screen .bar').getBoundingClientRect().height") < 36 or not pg.is_visible("#screen .bar .who"):
        fail(f"{tag} s{i}: app title bar squashed or hidden")
    cur_btn = pg.locator('.subnav button[aria-current="true"]')
    if cur_btn.count():
        bx = cur_btn.bounding_box(); nb = pg.locator(".subnav").bounding_box()
        if bx["x"] < nb["x"] - 1 or bx["x"] + bx["width"] > nb["x"] + nb["width"] + 1:
            fail(f"{tag} s{i}: current step cut off in the step row")
    sw = pg.evaluate("document.documentElement.scrollWidth")
    if sw > w + 1:
        fail(f"{tag} s{i}: sideways scroll ({sw} > {w})")
    for sel in ("#version-switch", "#guide-toggle", "#next" if i < 17 else "#back"):
        box = pg.locator(sel).bounding_box()
        if not box or box["x"] < 0 or box["x"] + box["width"] > w + 1:
            fail(f"{tag} s{i}: {sel} not reachable")


def main():
    if not PAGE.exists():
        print("FAIL: dist/index.html missing (run build.py)")
        sys.exit(1)
    SHOTS.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
        for version in VERSIONS:
            for w, h in WIDTHS:
                tag = f"{version}@{w}"
                pg, errs = open_page(b, w, h)
                pg.click(f'#version-switch [data-version="{version}"]')
                for i in range(1, 18):
                    check_screen(pg, tag, i, version, w)
                    if i in SHOT_AT:
                        pg.screenshot(path=str(SHOTS / f"{version}-{w}-s{i}.png"), full_page=True)
                    if i < 17:
                        pg.click("#next")
                for e in errs:
                    fail(f"{tag}: console error: {e}")
                pg.close()

        # Review focus 1: switching version keeps the current screen.
        pg, errs = open_page(b, 1280, 860)
        for _ in range(7):
            pg.click("#next")
        pg.click('#version-switch [data-version="ed"]')
        if screen(pg) != "s8":
            fail(f"RF1: version switch moved to {screen(pg)}")
        # Review focus 4: guide stays on across screens and versions.
        pg.click("#guide-toggle")
        pg.click("#next")
        pg.click('#version-switch [data-version="energy"]')
        if not pg.is_visible("#guide"):
            fail("RF4: guide hidden after next + version switch")
        # Review focus 5: plan edits survive Back and Next.
        while screen(pg) != "s11":
            pg.click("#next")
        pg.fill("#f-aim", "My own aim")
        pg.click("#next")
        pg.click("#back")
        if pg.input_value("#f-aim") != "My own aim":
            fail("RF5: plan edit lost after Next and Back")
        # Interactions run without errors.
        pg.click('#version-switch [data-version="general"]')
        for sel_screen, sel in (("s12", "#use-suggestion"), ("s15", "#adopt")):
            while screen(pg) != sel_screen:
                pg.click("#next")
            pg.click(sel)
        if "by week" not in pg.inner_text("#screen"):
            fail("s15: chart caption (what is measured) missing")
        if "Watching" not in pg.inner_text("#screen"):
            fail("Adopt did not move the Thread to Watching")
        for e in errs:
            fail(f"interactions: console error: {e}")
        pg.close()

        # Review fixes: phone layout, focus, hypothetical calibration, dark report, watching rows.
        pg, errs = open_page(b, 390, 844)
        pg.click('#version-switch [data-version="ed"]')
        if not pg.is_visible(".wn"):
            fail("phone: '(working name)' hidden")
        while screen(pg) != "s6":
            pg.click("#next")
        pg.click('[data-pick="1:monitor"]')
        if not pg.evaluate("document.activeElement && document.activeElement.dataset.pick === '1:monitor'"):
            fail("focus lost after choosing a baseline option")
        if pg.get_attribute("#screen", "aria-live"):
            fail("whole screen is a live region")
        pg.click("#next")
        if "more" not in pg.inner_text("#screen"):
            fail("dashboard Watching count not explained by rows")
        while screen(pg) != "s11":
            pg.click("#next")
        for f in ("#f-aim", "#f-change", "#f-test", "#f-prediction"):
            if pg.evaluate(f"(e => e.scrollHeight > e.clientHeight + 2)(document.querySelector('{f}'))"):
                fail(f"phone s11: {f} text cut off")
        pg.click("#next")
        if "Example:" not in pg.inner_text("#screen"):
            fail("s12 should read as a hypothetical")
        pg.close()
        pg = b.new_page(viewport={"width": 1280, "height": 860}, color_scheme="dark")
        pg.emulate_media(reduced_motion="reduce", color_scheme="dark")
        pg.goto(PAGE.as_uri())
        for _ in range(16):
            pg.click("#next")
        fill = pg.evaluate("getComputedStyle(document.querySelector('.sheet .fig text')).fill")
        if fill != "rgb(110, 110, 115)":
            fail(f"dark mode: report chart labels are {fill}, not the light palette")
        pg.close()

        # Standards comparison (energy) and finished charts.
        pg, errs = open_page(b, 390, 844)
        pg.click('#version-switch [data-version="energy"]')
        while screen(pg) != "s5":
            pg.click("#next")
        if "What they share" not in pg.inner_text("#screen"):
            fail("energy s5: no 'What they share' list")
        pg.click('[data-std="2"]')
        if pg.get_attribute('[data-std="2"]', "aria-pressed") != "true":
            fail("energy s5: picking a standard did not stick")
        while screen(pg) != "s6":
            pg.click("#next")
        if pg.locator(".sparkfig svg path").count() < 4:
            fail("s6: sparklines not drawn as smooth paths")
        pg.click('#version-switch [data-version="general"]')
        while screen(pg) != "s15":
            pg.click("#next")
        if pg.locator(".fig svg path.ln").count() < 3 or pg.locator(".fig svg rect.band").count() < 2:
            fail("s15: chart lacks smooth segments or cycle bands")
        for e in errs:
            fail(f"charts/standards: console error: {e}")
        pg.close()

        # Colour-coded baseline choices and dashboard.
        pg, errs = open_page(b, 1280, 860)
        while screen(pg) != "s6":
            pg.click("#next")
        if pg.locator(".theme .desc").count() != 4:
            fail("s6: theme descriptions missing")
        tones = pg.eval_on_selector_all(".theme", "els => els.map(e => e.dataset.tone)")
        if tones != ["dig", "normal", "monitor", "not"]:
            fail(f"s6: theme tones {tones}")
        strokes = pg.eval_on_selector_all(".sparkfig svg path.draw", "els => els.map(e => getComputedStyle(e).stroke)")
        if len(set(strokes)) != 4:
            fail(f"s6: sparklines not colour-coded by choice: {strokes}")
        if pg.locator(".choice button .dot").count() != 16:
            fail("s6: choice buttons missing legend dots")
        pg.click('[data-pick="0:normal"]')
        if pg.get_attribute(".theme >> nth=0", "data-tone") != "normal":
            fail("s6: tone did not follow the new choice")
        pg.click("#next")
        if pg.locator(".tone-normal").count() < 1 or pg.locator(".tone-monitor").count() < 1:
            fail("s7: watching rows not colour-coded")
        for e in errs:
            fail(f"tones: console error: {e}")
        pg.close()

        # Desktop layouts (wide only) and trend labels.
        pg, errs = open_page(b, 1280, 860)
        pg.click('#version-switch [data-version="ed"]')
        while screen(pg) != "s6":
            pg.click("#next")
        if pg.locator(".spark-cap").count() != 4 or "Patients per month" not in pg.inner_text("#screen"):
            fail("s6: trends not labelled with what they count")
        pg.click("#next")
        if not pg.is_visible(".preview"):
            fail("desktop s7: preview panel hidden")
        pg.click('[data-sel="2"]')
        if "Left without being seen" not in pg.inner_text(".preview"):
            fail("desktop s7: selecting a row did not update the preview")
        if screen(pg) != "s7":
            fail("desktop s7: selecting a row navigated away")
        pg.click('[data-sel="1"]')
        pg.click(".preview [data-go]")
        if screen(pg) != "s8":
            fail("desktop s7: Open Thread did not open the Thread")
        if not pg.is_visible(".records") or pg.locator(".rec").count() < 4:
            fail("desktop s8: records panel missing")
        pg.click("li[data-refs] >> nth=1")
        if pg.locator(".rec.hl").count() < 1:
            fail("desktop s8: clicking a claim did not highlight its records")
        while screen(pg) != "s11":
            pg.click("#next")
        if not pg.is_visible(".checks"):
            fail("desktop s11: checks panel missing")
        orig = pg.input_value("#f-test")
        pg.fill("#f-test", "Whole department, all shifts, for 2 weeks.")
        if "Why" not in pg.inner_text(".checks"):
            fail("desktop s11: calibration did not appear live")
        pg.click("#check-use")
        if pg.input_value("#f-test") != orig:
            fail("desktop s11: Use suggestion did not restore the test")
        for e in errs:
            fail(f"desktop: console error: {e}")
        pg.close()
        pg, errs = open_page(b, 390, 844)
        for target, sel in (("s7", ".preview"), ("s8", ".records"), ("s11", ".checks")):
            while screen(pg) != target:
                pg.click("#next")
            if pg.is_visible(sel):
                fail(f"phone {target}: {sel} should be desktop only")
        pg.close()

        # Stage sub-navigation and reporting-rate lines.
        pg, errs = open_page(b, 390, 844)
        pg.click('#version-switch [data-version="ed"]')
        pg.click("#next")
        names = pg.eval_on_selector_all(".subnav button", "els => els.map(e => e.textContent.trim())")
        if names != ["Connect", "Scope", "Profile", "Standards", "Baseline"]:
            fail(f"setup sub-navigation shows {names}")
        pg.click('.subnav button:has-text("Standards")')
        if screen(pg) != "s5":
            fail(f"sub-navigation to Standards went to {screen(pg)}")
        pg.click('.subnav button:has-text("Baseline")')
        rates = pg.eval_on_selector_all(".theme .rate", "els => els.map(e => e.textContent.trim())")
        expect = ["Up 15% · last 3 months vs the 9 before", "Steady · last 3 months vs the 9 before", "Up 8% · last 3 months vs the 8 before", "None since Aug"]
        if rates != expect:
            fail(f"s6 rates {rates}")
        if "not always a change in the problem" not in pg.inner_text("#screen"):
            fail("s6: reporting-rate note missing")
        sw = pg.evaluate("document.documentElement.scrollWidth")
        if sw > 391:
            fail(f"phone sub-navigation causes sideways scroll ({sw})")
        while screen(pg) != "s12":
            pg.click("#next")
        if pg.eval_on_selector_all(".subnav button", "els => els.map(e => e.textContent.trim())") != ["Draft plan", "Calibration"]:
            fail("plan sub-navigation missing")
        for e in errs:
            fail(f"subnav: console error: {e}")
        pg.close()

        # "Desktop view" tags on the three screens with a wide layout, and only there.
        for vw, txt in ((1280, "Desktop view"), (390, "Wider layout on desktop")):
            pg, errs = open_page(b, vw, 844)
            for i in range(1, 18):
                tags = [t.strip() for t in pg.locator(".desk-tag").all_inner_texts() if t.strip()]
                want = [txt] if i in (7, 8, 11) else []
                if tags != want:
                    fail(f"tag@{vw} s{i}: {tags} != {want}")
                if i < 17:
                    pg.click("#next")
            pg.close()

        # Stage names visible (faint) on phones, without overlap; thread fill ends at the current dot.
        for vw in (390, 360, 1280):
            pg, errs = open_page(b, vw, 844)
            for _ in range(13):
                pg.click("#next")
            boxes = pg.eval_on_selector_all(".stage span", "els => els.map(e => { const r = e.getBoundingClientRect(); return [r.left, r.right, r.top, r.bottom, getComputedStyle(e).display, +getComputedStyle(e).opacity] })")
            if any(bx[4] == "none" for bx in boxes):
                fail(f"stages@{vw}: some stage names hidden")
            for a_, b_ in zip(boxes, boxes[1:]):
                if a_[1] > b_[0] + 1:
                    fail(f"stages@{vw}: stage names overlap")
            if min(bx[0] for bx in boxes) < 0 or max(bx[1] for bx in boxes) > vw:
                fail(f"stages@{vw}: stage names off screen")
            if vw < 600 and not any(bx[5] < 1 for bx in boxes):
                fail(f"stages@{vw}: other stage names should be faint")
            end = pg.evaluate("(() => { const f = document.querySelector('.track i').getBoundingClientRect(); const d = document.querySelector('.stage.now b').getBoundingClientRect(); return [f.right, d.left + d.width / 2] })()")
            if abs(end[0] - end[1]) > 3:
                fail(f"stages@{vw}: thread fill ends at {end[0]:.0f}, current dot at {end[1]:.0f}")
            pg.close()

        # Light transitions: no full-page snapshot transitions; new screen fades in.
        pg, errs = open_page(b, 390, 844, reduced=False)
        pg.evaluate("() => { document.startViewTransition = () => { window.__vt = true; }; }")
        pg.click("#next")
        pg.click('#version-switch [data-version="ed"]')
        if pg.evaluate("window.__vt === true"):
            fail("motion: still uses full-page snapshot transitions")
        if pg.evaluate("document.querySelector('#screen .body').classList.contains('enter')") is not True:
            fail("motion: new screen does not fade in")
        pg.close()

        # Full motion once: no errors with animations on.
        pg, errs = open_page(b, 1280, 860, reduced=False)
        for _ in range(16):
            pg.click("#next")
            pg.wait_for_timeout(120)
        pg.wait_for_timeout(600)
        for e in errs:
            fail(f"motion: console error: {e}")
        pg.close()
        b.close()

    if fails:
        print("FAIL\n" + "\n".join(fails[:40]))
        sys.exit(1)
    print("PASS walkthrough: 3 versions x 2 widths x 17 screens, review focus 1/3/4/5, motion run")


if __name__ == "__main__":
    main()
