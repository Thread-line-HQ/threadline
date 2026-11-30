// evidence.js — evidence selection: code only, no prompt and no retry.
//
//   picks library items for this Thread from what the analysis found (selectEvidence)
//   hands on      the chosen evidence items

import { selectEvidence } from "./helpers.js";

export function evidenceStep(ctx) {
  const { evidenceLibrary, domain, analysis, note } = ctx;
  return {
    name: "evidence",
    run: () => selectEvidence(evidenceLibrary, domain, analysis),
    retry: "None: no model is asked.",
    after: (evidence) => {
      if (evidence.length === 0) note("evidence", "No library evidence matched this Thread's contributing conditions.");
      return { evidence };
    },
  };
}
