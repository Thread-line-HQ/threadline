"""Checks the walkthrough's sample content (Task 1)."""
import json, pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "content.js"
ALL = [f"s{i}" for i in range(1, 18)]
EXPECTED = {"general": ALL, "ed": ALL, "energy": ALL[:12]}


def strings(obj):
    if isinstance(obj, str):
        yield obj
    elif isinstance(obj, dict):
        for v in obj.values():
            yield from strings(v)
    elif isinstance(obj, list):
        for v in obj:
            yield from strings(v)


def main():
    assert SRC.exists(), "content.js missing"
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = b.new_page()
        pg.set_content("<html><body></body></html>")
        pg.add_script_tag(content=SRC.read_text())
        data = json.loads(pg.evaluate("JSON.stringify(CONTENT)"))
        b.close()
    fails = []
    for v, keys in EXPECTED.items():
        got = sorted(data["versions"][v]["screens"].keys(), key=lambda k: int(k[1:]))
        if got != keys:
            fails.append(f"{v}: screens {got} != {keys}")
        for k in ("label", "program", "thread"):
            if not data["versions"][v].get(k):
                fails.append(f"{v}: missing {k}")
    # Headlines must state the same medians the charts compute (no invented numbers).
    def med(a):
        s = sorted(a); m = len(s) // 2
        v = s[m] if len(s) % 2 else (s[m - 1] + s[m]) / 2
        return f"{v:g}"
    for v in ("general", "ed"):
        s14, s15 = data["versions"][v]["screens"]["s14"], data["versions"][v]["screens"]["s15"]
        for n in (med(s14["baseline"]), med(s14["test"])):
            if n not in s14["result"]:
                fail_msg = f"{v} s14: result does not state median {n}"
                fails.append(fail_msg)
        if med(s15["test2"]) not in s15["result"]:
            fails.append(f"{v} s15: result does not state median {med(s15['test2'])}")
    import re
    for v, vd in data["versions"].items():
        sc = vd["screens"]
        # Baseline theme counts equal the months drawn.
        for t in sc["s6"]["themes"]:
            if t["count"] != sum(t["trend"]):
                fails.append(f"{v} s6: '{t['name']}' count {t['count']} != trend sum {sum(t['trend'])}")
        # "Up P% on baseline" agrees with "N reports in 7 weeks against a baseline of about B a month" (Oct 1 to Nov 20).
        m = re.search(r"(\d+) reports in 7 weeks against a baseline of about (\d+) a month", sc["s8"]["real"][0]["text"])
        worse = next(i for i in sc["s7"]["items"] if i["kind"] == "worse")
        p = re.search(r"Up (\d+)%", worse["meta"])
        if not (m and p):
            fails.append(f"{v}: cannot read the rise claim")
        else:
            actual = int(m.group(1)) / (int(m.group(2)) * 51 / 30.4) - 1
            if abs(actual - int(p.group(1)) / 100) > 0.06:
                fails.append(f"{v}: says up {p.group(1)}% but records give {actual:.0%}")
        # Observers named in the log also appear in the record.
        if "s13" in sc:
            who = {e["who"] for e in sc["s16"]["entries"]}
            for l in sc["s13"]["logs"]:
                if l["who"] not in who:
                    fails.append(f"{v} s16: {l['who']} logged an observation but is missing from the record")
    for v, vd in data["versions"].items():
        for th in vd["screens"]["s6"]["themes"]:
            dsc = th.get("desc", "")
            if not dsc or len(dsc) > 90:
                fails.append(f"{v} s6: '{th['name']}' needs a one-line description (max 90 chars)")
    for v, vd in data["versions"].items():
        sc = vd["screens"]
        for th in sc["s6"]["themes"]:
            if not th.get("noun") or not th.get("src"):
                fails.append(f"{v} s6: '{th['name']}' must say what it counts (noun) and where from (src)")
        lwbs = [th for th in sc["s6"]["themes"] if th["name"].startswith("Left without")]
        if lwbs and lwbs[0].get("noun") != "patients":
            fails.append(f"{v} s6: left without being seen counts patients, not reports")
        for it in sc["s7"]["items"]:
            if len(it.get("trend", [])) != 8 or not it.get("unit"):
                fails.append(f"{v} s7: '{it['name']}' needs an 8-week trend and unit")
        worse = next(i for i in sc["s7"]["items"] if i["kind"] == "worse")
        m = re.search(r"(\d+) reports in 7 weeks", sc["s8"]["real"][0]["text"])
        if m and sum(worse.get("trend", [0])[1:]) != int(m.group(1)):
            fails.append(f"{v} s7: worse trend last 7 weeks {sum(worse.get('trend',[0])[1:])} != {m.group(1)} reports")
        recs = {r["id"] for r in sc["s8"].get("records", [])}
        if len(recs) < 4:
            fails.append(f"{v} s8: needs at least 4 record excerpts")
        for part in ("real", "why"):
            for claim in sc["s8"][part]:
                for r in claim.get("refs", []) or ["missing"]:
                    if r not in recs:
                        fails.append(f"{v} s8: claim cites unknown record {r}: {claim['text'][:40]}")
    cmp_ = data["versions"]["energy"]["screens"]["s5"].get("compare")
    if not cmp_ or len(cmp_.get("options", [])) != 3 or len(cmp_.get("shared", [])) < 3:
        fails.append("energy s5: needs a comparison of 3 standards with what they share")
    if "CTAS 3 to 5" not in data["versions"]["ed"]["screens"]["s11"]["fields"]["change"]:
        fails.append("ed s11: rounds must be scoped to CTAS 3 to 5 (CTAS 2 needs 15-minute checks)")
    for s in ALL:
        if not data["guide"].get(s):
            fails.append(f"guide missing {s}")
    for t in strings(data):
        if "—" in t:
            fails.append(f"em dash in: {t[:60]}")
        if "undefined" in t:
            fails.append(f"'undefined' in: {t[:60]}")
    if fails:
        print("FAIL\n" + "\n".join(fails))
        sys.exit(1)
    print("PASS content: 3 versions, guide for 17 screens, no em dashes")


if __name__ == "__main__":
    main()
