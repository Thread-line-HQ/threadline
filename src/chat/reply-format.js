// reply-format.js — Formatted replies: the AI's Markdown turned into safe HTML, with citation buttons.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import { replaceCitations, markMadeUpCitations } from "../passages.js";
import { plainTimesInMarkdown } from "../signalsFormat.js";
import { marked } from "../vendor/marked.esm.js";
import DOMPurify from "../vendor/purify.es.mjs";

// ---------- Formatted replies ----------
// The AI writes Markdown (**bold**, lists, `code`...). marked turns that into HTML,
// then DOMPurify removes anything unsafe (scripts, etc.) before it goes on screen.
// Images are blocked too: a document could trick the AI into writing an image link
// that quietly sends your text to some website when the image loads.
marked.setOptions({ breaks: true }); // a single line break in the reply stays a line break

// `madeUp`: source numbers the reply cites that weren't sent (madeUpCitations); they're shown
// as "[7: no such source]", never as a citation button and never removed.
export function showFormatted(element, text, citations, numberOf, madeUp = []) {
  // Record timestamps the AI copies ("2026-09-20T16:10") read as "Sep 20, 4:10 pm", as in
  // Signals. Display only: the saved reply and the export keep the AI's exact words.
  let markdown = tidyCodeFences(text);
  // Swap citations for placeholders that survive Markdown and cleaning…
  markdown = markMadeUpCitations(markdown, madeUp, (n) => `⟦x${n}⟧`);
  if (citations) markdown = replaceCitations(markdown, citations, (n) => `⟦${n}⟧`);
  markdown = plainTimesInMarkdown(markdown);
  let html = DOMPurify.sanitize(marked.parse(markdown), { FORBID_TAGS: ["img", "style", "form", "input"] });
  // …then turn the placeholders into citation buttons.
  html = html.replace(/⟦(\d+)⟧/g, (_, n) => {
    const key = `${citations[n].docId}#${citations[n].index}`;
    return `<button type="button" class="cite" data-key="${key}">${numberOf.get(key) ?? "?"}</button>`;
  });
  html = html.replace(/⟦x(\d+)⟧/g, (_, n) =>
    `<span class="cite-made-up" title="The AI cited a source number it wasn't given">[${n}: no such source]</span>`);
  element.innerHTML = html;
}

// Small models often indent a code block's ``` line (to put it under a bullet)
// but not the code itself, which breaks the block. So we move every ``` line to
// the left edge, and un-indent the code inside by the same amount when it has it.
function tidyCodeFences(text) {
  let inCode = false;
  let indent = "";
  return text
    .split("\n")
    .map((line) => {
      const fence = line.match(/^(\s*)```/);
      if (fence) {
        if (!inCode) indent = fence[1];
        inCode = !inCode;
        return line.trimStart();
      }
      if (inCode && indent && line.startsWith(indent)) return line.slice(indent.length);
      return line;
    })
    .join("\n");
}
