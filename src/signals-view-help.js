// signals-view-help.js — The Help view: the Signals guide, shown as written (docs/guide-signals.md).
// Part of the Signals screen, split out of signals-ui.js (docs/specs/2026-11-29-architecture-tidy.md).

import guideText from "../docs/guide-signals.md?raw"; // the Help view shows the guide as written, so it can't drift
import { $, text } from "./signals-helpers.js";
import { section } from "./signals-thread.js";
import { tourButton } from "./signals-tour.js";

// ---------- Help: the Signals guide (docs/guide-signals.md), shown as written ----------
// A small reader for the guide's own Markdown (headings, paragraphs, lists, tables, **bold**,
// *italic*). Everything is built as text nodes, never as HTML.
function inlineText(line) {
  const frag = document.createDocumentFragment();
  for (const part of line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/)) {
    if (!part) continue;
    if (part.startsWith("**")) frag.append(text("strong", "", part.slice(2, -2)));
    else if (part.startsWith("*")) frag.append(text("em", "", part.slice(1, -1)));
    else frag.append(document.createTextNode(part));
  }
  return frag;
}
function renderGuide(markdown) {
  const article = document.createElement("article");
  article.className = "help-guide";
  const lines = markdown.replace(/\r/g, "").split("\n");
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      const h = document.createElement(`h${heading[1].length + 1}`);
      h.append(inlineText(heading[2]));
      article.append(h);
      i++;
      continue;
    }
    if (line.startsWith("|")) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith("|")) rows.push(lines[i++]);
      const cells = (r) => r.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const table = document.createElement("table");
      const thead = table.createTHead().insertRow();
      for (const c of cells(rows[0])) {
        const th = document.createElement("th");
        th.append(inlineText(c));
        thead.append(th);
      }
      const body = table.createTBody();
      for (const r of rows.slice(2)) {
        const tr = body.insertRow();
        for (const c of cells(r)) tr.insertCell().append(inlineText(c));
      }
      const wrap = document.createElement("div");
      wrap.className = "help-table";
      wrap.append(table);
      article.append(wrap);
      continue;
    }
    if (/^- /.test(line)) {
      // Each item may carry on over indented lines; join them first so **bold** can span lines.
      const items = [];
      while (i < lines.length && (/^- /.test(lines[i]) || /^\s{2,}\S/.test(lines[i]))) {
        if (/^- /.test(lines[i])) items.push(lines[i].slice(2).trim());
        else items[items.length - 1] += ` ${lines[i].trim()}`;
        i++;
      }
      const ul = document.createElement("ul");
      for (const item of items) {
        const li = document.createElement("li");
        li.append(inlineText(item));
        ul.append(li);
      }
      article.append(ul);
      continue;
    }
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(#|\||- )/.test(lines[i])) para.push(lines[i++].trim());
    const p = document.createElement("p");
    p.append(inlineText(para.join(" ")));
    article.append(p);
  }
  return article;
}
export function renderHelp() {
  const box = $("signals-overview");
  box.innerHTML = "";
  const intro = document.createElement("div");
  intro.className = "tour-intro";
  intro.append(text("p", "", "New here? A short tour points to the main parts of the screen, one at a time."), tourButton("Take the tour"));
  box.append(intro, section("help-section", "", "", renderGuide(guideText)));
}
