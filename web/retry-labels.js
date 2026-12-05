// Build-time only (imported by vite.config.js; never bundled). For the web build's sample data:
// replaces the engine's exact retry messages (what it sends back to the model when a code check
// fails) with short plain-language labels of what happened, so the "Code checks" list stays
// populated without publishing the engine's wording. The Mac app keeps the full messages.

// Each test looks for a fragment of one engine message. A log entry can hold several messages
// joined by "; " (and some messages contain "; " themselves), so labelsIn() finds every
// fragment in the whole text rather than splitting it.
const LABELS = [
  [/the quote "[^"]*" is too short|quote at least \d+ words/, "Quote too short"],
  [/needs a quote copied exactly|joining pieces|the quote "[^"]*" isn't in that record/, "Quote didn't match its source"],
  [/mentions [^;]*?, which (isn't|aren't) in /, "A number wasn't in the cited records"],
  [/as references like \{|time or date as \{|isn't a reference this can fill|\{[A-Z]+-[^}]*\}[^;]*? (isn't|doesn't)/, "A figure reference didn't fit its record"],
  [/The card has \d+ words; the limit is/, "Card too long"],
  [/has no field "|has no number field "|in that record, not |needs record_values|leave quote empty|leave record_values empty/, "Record values didn't match the record"],
  [/The time window [^;]*? has no cited record/, "A time window had no cited record"],
  [/describes a safety-relevant condition [^;]*? so it supports the pattern/, "Safety record listed as not fitting"],
  [/a safety-relevant condition [^;]*? and is in neither supporting_evidence nor evidence_that_does_not_fit|None of the records that show a safety-relevant condition/, "Safety record left out of both lists"],
  [/a safety-relevant condition [^;]*? doesn't describe it/, "Cited record didn't describe the safety condition"],
  // The wording check (src/wording.js, 2026-11-26).
  [/but its quote says the opposite/, "Finding said the opposite of its quote"],
  [/but its quote gives [^;]*?\("/, "Finding's figure contradicted its quote"],
  [/uses a time of day \([^)]*\) as a length of time/, "Time of day used as a length of time"],
  [/has \d+ sentences; rule \d+ allows/, "Rationale too long"],
  [/one option whose "type" is exactly "Learn more"/, "No \"Learn more\" option"],
  // The pattern check (src/pipeline/patternCheck.js; off by default).
  [/A second reading of the records found a problem with \S+: the finding/, "Second reading: a cited record didn't show its finding"],
  [/A second reading of the records found a problem with \S+: it is cited as support, but the record goes against the pattern/, "Second reading: a cited record went against the pattern"],
  [/the finding "[^"]*" isn't one of the findings citing that record/, "Second reading named a finding that doesn't cite the record"],
  [/the record_words "[^"]*" aren't in that record/, "Second reading quoted words not in the record"],
  // The length cap on an answer (src/model.js, 2026-11-25).
  [/The answer ran on past [\d,]+ tokens without finishing/, "Answer ran on and was stopped"],
  // The analysis step's own checks (src/pipeline/analysis.js).
  [/Graph node ids must be unique/, "Two map boxes had the same name"],
  [/looks like a person's name/, "Possible person's name"],
  [/labels individual behaviour/, "Behaviour label"],
  [/isn't a record this can cite|doesn't exist|unknown (record|source)/, "Cited a record that doesn't exist"],
  [/is not one of |must be at (least|most) |: missing "|unexpected field "|needs at least \d+ items|allows at most \d+ items/, "Answer didn't fit the required format"],
];
const FALLBACK = "A code check found a problem";

/** Every label whose message appears in the text, in the order they appear. */
export function labelsIn(text) {
  const found = LABELS.map(([test, label]) => [String(text).search(test), label]).filter(([at]) => at >= 0);
  const labels = [...new Set(found.sort((a, b) => a[0] - b[0]).map(([, label]) => label))];
  return labels.length ? labels : [FALLBACK];
}

/** A short label for one engine problem message. */
export const labelFor = (message) => labelsIn(message)[0];

// llm.js: problems on the first answer get one retry; problems on the retry stop the step.
const afterText = (attempt) => (attempt >= 2 ? "step stopped after the retry" : "retried once");

/** One run-log entry, with any exact engine wording replaced by a label. */
export function labelLogEntry(entry) {
  if (entry.type === "problems") {
    return { ...entry, detail: `${labelsIn(entry.detail).join("; ")}; ${afterText(entry.attempt ?? 1)}` };
  }
  if (entry.type === "unverified_removed") {
    // `<path>: "<model's wording>": unverified, removed (<engine message>)`
    const item = String(entry.detail).match(/^[^"]*("[^"]*")/)?.[1];
    const why = String(entry.detail).match(/\((.*)\)$/s)?.[1] ?? "";
    return { ...entry, detail: `${item ? `Removed ${item}` : "Removed an item"}: ${labelFor(why).toLowerCase()}` };
  }
  return entry; // "adjusted" and other code-side notes were never sent to the model
}

/** Every `problem` field (items the checks removed or replaced, in run.meta.verification) labelled. */
function labelProblems(value) {
  if (Array.isArray(value)) return value.map(labelProblems);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, v]) =>
    [key, key === "problem" && typeof v === "string" ? labelFor(v) : labelProblems(v)]));
}

/** A saved Thread, with its run logs and removed-item reasons labelled. */
export function labelThread(thread) {
  return {
    ...thread,
    runs: (thread.runs ?? []).map((run) => ({ ...labelProblems(run), log: (run.log ?? []).map(labelLogEntry) })),
  };
}

/**
 * src/verify.js as the web build sees it: the same checks, but each returned or pushed
 * message is a label instead of the engine's wording. (The web build only asks whether a
 * quote matches, never shows the message.)
 */
export function labelVerifySource(code) {
  return code.replace(/(return|push\()\s*`((?:[^`\\]|\\.)*)`/g, (_, keyword, text) => `${keyword} ${JSON.stringify(labelFor(text))}`);
}
