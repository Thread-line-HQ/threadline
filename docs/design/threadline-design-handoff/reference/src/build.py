"""Builds dist/index.html: one self-contained page from src/, content.js and Lucide icons."""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent
LUCIDE = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/lucide/node_modules/lucide-static/icons")
NAMES = ["plug-zap", "shield-check", "book-open", "layout-dashboard", "file-text", "users", "lightbulb",
         "clipboard-list", "sliders-horizontal", "notebook-pen", "chart-line", "circle-check", "archive",
         "share", "chevron-left", "chevron-right", "info", "sparkles", "user-plus", "upload", "download",
         "copy", "flag", "triangle-alert", "lock", "eye", "trending-up", "radio", "plus", "database", "trending-down", "minus", "monitor", "message-square", "settings", "chevrons-up-down", "search", "corner-down-left", "arrow-up-down", "layout-grid",
         "messages-square", "folder-open", "message-circle", "gauge", "ticket", "file-lock", "clock", "calendar-clock",
         "layers", "server", "cpu", "arrow-right", "arrow-down"]


def icons():
    out = {}
    for n in NAMES:
        svg = (LUCIDE / f"{n}.svg").read_text()
        out[n] = re.sub(r"\s+", " ", re.search(r"<svg[^>]*>(.*)</svg>", svg, re.S).group(1)).strip()
    return "/* Icons: Lucide (ISC licence) */\nconst ICONS = " + json.dumps(out) + ";\n"


def main():
    page = (ROOT / "src" / "index.template.html").read_text()
    js = (ROOT / "content.js").read_text() + "\n" + icons() + "\n" + (ROOT / "src" / "app.js").read_text()
    page = page.replace("/*{{CSS}}*/", (ROOT / "src" / "styles.css").read_text())
    page = page.replace("/*{{JS}}*/", js)
    out = ROOT / "dist" / "index.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(page)
    print(f"built {out} ({len(page) // 1024} KB)")


if __name__ == "__main__":
    main()
