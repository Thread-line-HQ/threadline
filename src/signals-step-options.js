// signals-step-options.js — Thread page, step 4 "What could be done": the options, drafted for a person to judge.
// Part of the Signals screen, split out of signals-ui.js (docs/specs/2026-11-29-architecture-tidy.md).

import { current } from "./threads.js";
import { actionButton } from "./signals-parts.js";
import { headerActions } from "./signalsData.js";
import { sigState } from "./signals-state.js";
import { text, labelled, placeholderTag } from "./signals-helpers.js";
import { renderSignals } from "./signals-page.js";
import { kindHere } from "./signals-setup.js";
import { section } from "./signals-thread.js";

// The Thread page is one page, in the order a person decides (THREAD_STEPS); no tabs.
const openOptions = new Set(); // options whose full reasoning is open

// Options: cards in a row on a light purple panel; the recommended one outlined in purple.
export function optionsSection(thread) {
  const { evidence, options } = current(thread).steps;
  const rec = options.recommendation;
  const leading = options.options.find((o) => o.option_id === rec.leading_option_id);
  const ordered = [...(leading ? [leading] : []), ...options.options.filter((o) => o !== leading)];
  const row = document.createElement("div");
  row.className = "tp-options";
  for (const o of ordered) {
    const card = document.createElement("div");
    card.className = `tp-option${o === leading ? " is-suggested" : ""}`;
    const top = document.createElement("div");
    top.append(text("span", `tag ${o === leading ? "tag-suggested" : ""}`, o === leading ? "Threadline's suggestion" : o.type === "Learn more" ? "Learn more first" : o.type));
    const facts = document.createElement("div");
    facts.className = "tp-option-facts";
    facts.append(labelled("Trade-off", o.local_fit), labelled("Review", `after ${o.revisit_after_days} days`));
    const more = actionButton(openOptions.has(o.option_id) ? "Hide full reasoning" : "See full reasoning", {
      onClick: () => {
        if (!openOptions.delete(o.option_id)) openOptions.add(o.option_id);
        renderSignals();
      },
    });
    more.setAttribute("aria-expanded", String(openOptions.has(o.option_id)));
    card.append(top, text("div", "tp-option-title", o.title), text("p", "tp-option-about", o.description), facts, more);
    // The whole card opens and closes its reasoning (the button is the same action, for the keyboard).
    card.classList.add("is-openable");
    card.onclick = (e) => { if (!e.target.closest("button, a, summary") && !getSelection()?.toString()) more.click(); };
    if (openOptions.has(o.option_id)) {
      if (o === leading) card.append(labelled("Why this one", rec.rationale), labelled("What would change it", rec.would_change_if), text("p", "brief-small", `Recommendation confidence: ${rec.confidence}`));
      card.append(optionDetails(o, evidence));
    }
    row.append(card);
  }
  const strength = text("span", "brief-small", `Evidence strength: ${leading?.evidence_strength ?? "None"}.${current(thread).meta.placeholder_evidence ? " The evidence library still holds placeholders." : ""}`);
  const cited = [...new Set(options.options.flatMap((o) => o.evidence_ids))].map((id) => evidence.find((e) => e.evidence_id === id)).filter(Boolean);
  const library = document.createElement("details");
  library.className = "tp-row";
  library.append(text("summary", "", `Library evidence (${cited.length})`));
  if (cited.length === 0) library.append(text("p", "brief-small", "No library evidence. Options rely on the records and local judgment."));
  for (const e of cited) {
    const item = text("div", "brief-evidence", `${e.evidence_id} · ${e.title} `);
    item.append(text("span", "brief-small", `(${e.source_type}, strength ${e.strength}). ${e.citation}`));
    if (e.synthetic_placeholder) item.append(placeholderTag());
    library.append(item);
  }
  const note = kindHere(thread) === "manager" ? headerActions(thread, sigState.role).note : "";
  return section("tp-approaches", "Possible approaches", "Drafted approaches, each with the evidence behind it.",
    strength, row, note ? text("p", "brief-small", note) : null, library);
}

// Details for one option: trade-off, pressure transfer, roles, how we'd know, when to revisit.
function optionDetails(o, evidence) {
  const d = document.createElement("div");
  d.className = "brief-option-details";
  d.append(
    labelled("Local fit / trade-off", o.local_fit),
    labelled("Possible pressure transfer", o.possible_pressure_transfer),
    labelled("Roles to involve", o.roles_to_involve.join(", ") || "—"),
    labelled("How we would know", o.how_we_would_know),
    labelled("Revisit or stop if", `${o.revisit_or_stop_if} (review after ${o.revisit_after_days} days)`),
  );
  const ev = o.evidence_ids.map((id) => evidence.find((e) => e.evidence_id === id)).filter(Boolean);
  d.append(text("p", "brief-small", `Evidence: ${ev.length ? ev.map((e) => e.evidence_id).join(", ") : "No library evidence"} (strength ${o.evidence_strength})`));
  if (ev.some((e) => e.synthetic_placeholder)) d.append(placeholderTag());
  return d;
}
