// wording.js — does the wording say what the records say? (docs/specs/2026-11-26-wording-check.md)
//
// The checks in verify.js make sure every quote is in its record and every number is in the
// records. These look at what the words claim, with fixed word lists and rules (no model calls),
// so they are fast, the same every run, and testable:
//
//   W1  a cause stated as fact ("leading to", "due to"…) with no "may", "could"… before it in the
//       same sentence. Shared rule 2 forbids it. Flagged and shown; no retry (founder, 2026-11-26).
//   W2  a quoted finding that says the opposite of its quote (the quote has "did not", the
//       finding doesn't, and the words after the negation are the finding's). A plain "no" in
//       the quote isn't read as a denial ("no available monitored bed" fits "bed shortage").
//       One retry, then the finding is removed.
//   W3  a finding with a threshold ("over 60 minutes") whose quote has a figure in the same unit
//       on the wrong side of it ("about 15 minutes"). One retry, then removed.
//   W4  one record written up as many ("Patients expressed frustration" from one complaint).
//       Flagged and shown; no retry.
//   W5  a pressure-map role its cited records don't name (all its words, or a short form:
//       "RN" for nurse), not marked Inferred.
//       Code relabels it Inferred (shared rule 3), and logs it.
//   W6  a time of day used as a length of time ("waited 16:10"). One retry, then the finding is
//       removed or the wording replaced, like a number that isn't in the records.
//
// Nothing here changes what a record says or writes a claim of its own.

// ---------- W1: a cause stated as fact ----------

const CAUSE = /\b(due to|because of|as a result(?: of)?|lead(?:s|ing)? to|led to|result(?:s|ed|ing)? in|caus(?:e|es|ed|ing))\b/gi;
// Hedges that make a cause a possibility, if they come before it in the same sentence. "Records
// suggest" isn't one: in "Records suggest X, leading to Y" the cause is still stated as fact
// (founder, 2026-11-26).
const HEDGE = /\b(may|might|could|possibly|possible|potentially|perhaps|appears? to|seems? to|likely)\b/i;

/** The sentences of a text (split after . ! or ? followed by a space). */
const sentencesOf = (text) => String(text ?? "").split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);

/**
 * W1. The sentences in a text that state a cause as fact.
 * @param {string} text
 * @returns {{sentence: string, words: string[]}[]}  Each unhedged sentence, with its cause words.
 */
export function causesStatedAsFact(text) {
  return sentencesOf(text).flatMap((sentence) => {
    const words = [];
    for (const m of sentence.matchAll(CAUSE)) {
      if (!HEDGE.test(sentence.slice(0, m.index))) words.push(m[0].toLowerCase());
    }
    return words.length ? [{ sentence, words }] : [];
  });
}

// ---------- W2: the finding says the opposite of its quote ----------

// What turns a statement round. "no" counts only on the finding's side ("No monitored bed…" can
// rightly report "no available monitored bed"), and "without" and "until" aren't on either list
// ("work began without verification" is not a denial that work began).
const QUOTE_NEGATION = /\b(not|never|no longer)\b|n['\u2019]t\b/i;
const FINDING_NEGATION = /\b(not|never|no|no longer|none|without)\b|n['\u2019]t\b/i;
const STOP = new Set(("a an the and or but of in on at to for from with by as is was were be been being had has have " +
  "this that these those it its their there after before over under above below more than less into onto " +
  "when while during per who whom which what about".split(" ")));
/** Content words, lower-cased, with a plural "s" taken off ("permits" → "permit"). */
const contentWords = (text) => new Set(String(text ?? "").toLowerCase().split(/[^a-z0-9-]+/)
  .filter((w) => w.length > 2 && !STOP.has(w)).map((w) => SAME[w] ?? w.replace(/(?<=[a-z]{3})s$/, "")));
// Words that mean the same thing here, so "did not begin work" is about "Work started".
const SAME = { begin: "start", began: "start", begun: "start", beginning: "start", started: "start", starting: "start", starts: "start" };

/**
 * W2. A problem if the quote denies something the finding asserts: the quote has a negation,
 * the finding has none, and they share at least two content words (so they talk about the same
 * thing). Null otherwise.
 */
export function negationProblem(finding, quote) {
  if (!quote || !QUOTE_NEGATION.test(quote) || FINDING_NEGATION.test(finding)) return null;
  const mine = contentWords(finding);
  const shared = [...contentWords(quote)].filter((w) => mine.has(w));
  if (shared.length < 2) return null;
  // The negation must be about what the finding says: the few words right after it ("did not
  // begin work") share a word with the finding. "did not see a physician for 85 minutes" is a
  // wait, not a denial of "Waits after rooming over 60 minutes".
  const m = quote.match(QUOTE_NEGATION);
  const after = quote.slice(m.index + m[0].length).split(/\s+/).filter(Boolean).slice(0, 4).join(" ");
  if (![...contentWords(after)].some((w) => mine.has(w))) return null;
  return `the finding says "${finding}", but its quote says the opposite ("${quote.trim()}"). ` +
    "Cite a record that says what the finding says, or, if this record shows it did not happen, " +
    "list it under evidence_that_does_not_fit instead.";
}

// ---------- W3: the quote's figure contradicts the finding's ----------

// A threshold in a finding: "over 60 minutes", "above 90%", "more than 6 permits", "under 2 hours".
const THRESHOLD = /\b(over|above|more than|exceeding|exceeded|greater than|at least|under|below|less than|fewer than)\s+(\d+(?:\.\d+)?)\s*(%|percent|minutes?|mins?|hours?|hrs?|permits?)\b/i;
// A figure with a unit in the quote: "85 minutes", "about 15 minutes", "a 2-hour wait", "8 active permits".
const FIGURE = /(\d+(?:\.\d+)?)[\s-]*(?:active\s+)?(%|percent|minutes?|mins?|hours?|hrs?|permits?)\b/gi;
const unitOf = (u) => {
  const x = u.toLowerCase();
  if (x === "%" || x === "percent") return ["percent", 1];
  if (x.startsWith("min")) return ["time", 1];
  if (x.startsWith("h")) return ["time", 60]; // hours, in minutes
  return ["permits", 1];
};

/**
 * W3. A problem if the finding states a threshold and every figure in its quote with the same
 * unit is on the wrong side of it ("over 60 minutes" against "about 15 minutes"). Null if the
 * quote has no such figure, or one that fits.
 */
export function figureProblem(finding, quote) {
  const t = String(finding ?? "").match(THRESHOLD);
  if (!t || !quote) return null;
  const [kind, scale] = unitOf(t[3]);
  const limit = Number(t[2]) * scale;
  const above = !/^(under|below|less than|fewer than)$/i.test(t[1]);
  const figures = [...quote.matchAll(FIGURE)].map((m) => [unitOf(m[2]), Number(m[1])])
    .filter(([[k]]) => k === kind).map(([[, s], n]) => n * s);
  if (figures.length === 0) return null;
  const fits = (n) => (above ? n > limit || (/^at least$/i.test(t[1]) && n === limit) : n < limit);
  if (figures.some(fits)) return null;
  return `the finding says "${finding}", but its quote gives ${quote.match(FIGURE).join(", ")} ("${quote.trim()}"). ` +
    "Cite a record whose figure fits the finding, or list this one under evidence_that_does_not_fit.";
}

// ---------- W6: a time of day used as a length of time ----------

const CLOCK_AS_WAIT = /\b(waited|waits?|waiting|wait time of|wait of|for)\s+(about\s+|around\s+|over\s+)?(\d{1,2}:\d{2})(?!\s*(?:to|-|–)\s*\d)/i;

/** W6. A problem if a time of day ("16:10") is used as how long something took. Null otherwise. */
export function clockAsWaitProblem(text) {
  const m = String(text ?? "").match(CLOCK_AS_WAIT);
  if (!m) return null;
  return `"${m[0].trim()}" uses a time of day (${m[3]}) as a length of time. ` +
    "Give the wait in minutes or hours, as the record does, or leave the length out.";
}

// ---------- W4: one record written up as many ----------

// People words, and the records that can speak for them.
const PEOPLE = /\b(patients|staff|nurses|physicians|crews|contractors|workers|inspectors|families)\b\s+(?:\w+\s+){0,2}?(experienced|waited|reported|expressed|complained|felt|began|started|said)\b/i;
const VOICE = new Set(["expressed", "complained", "felt", "said"]); // only a complaint speaks like this
const QUALITATIVE = new Set(["complaint", "incident_report", "near_miss"]);
const singular = (w) => w.toLowerCase().replace(/ies$/, "y").replace(/s$/, "");

/**
 * W4. Wording that writes one record up as many: a plural people word with an experience verb
 * ("Patients expressed…") where the cited records hold at most one record that mentions those
 * people (only complaints count for "expressed", "complained", "felt", "said").
 * @param {string} text
 * @param {object[]} citedRecords  The records the Thread's findings cite.
 * @returns {{text: string, phrase: string, records: number}|null}
 */
export function oneAsMany(text, citedRecords) {
  const m = String(text ?? "").match(PEOPLE);
  // "some contractors may have felt pressured" is a possibility, not a report (as for W1).
  if (!m || HEDGE.test(m[0])) return null;
  const who = singular(m[1]);
  const speaking = VOICE.has(m[2].toLowerCase());
  const n = citedRecords.filter((r) => QUALITATIVE.has(r.source_type) && (!speaking || r.source_type === "complaint") &&
    recordText(r).includes(who)).length;
  return n <= 1 ? { text: String(text), phrase: m[0], records: n } : null;
}

// ---------- W5: a role none of its cited records mentions ----------

// Words too general to look for ("Charge nurse" is looked for as "charge" and "nurse").
const GENERIC = new Set(["lead", "leads", "team", "teams", "staff", "role", "roles", "unit", "the", "and"]);
/** Everything a record says, lower-cased, to look words up in (its text and its field names). */
const recordText = (r) => JSON.stringify(r ?? {}).toLowerCase().replace(/_/g, " ");

/**
 * W5. True if a role's words aren't all in the records cited for it (so the records don't name
 * that role: "Charge nurse" citing a triage RN's report), false if they are or the role has no
 * words to look for ("Staff").
 */
export function roleUnsupported(role, citedRecords) {
  const words = String(role ?? "").toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && !GENERIC.has(w)).map(singular);
  if (words.length === 0) return false;
  const text = citedRecords.map(recordText).join(" ");
  const said = (w) => text.includes(w) || (ALSO[w] ?? []).some((a) => new RegExp(`\\b${a}\\b`).test(text));
  return !words.every(said);
}
// Short forms a record may use for a role word: a "triage RN" is a nurse.
const ALSO = { nurse: ["rn", "rns", "lpn"], physician: ["md", "doctor"] };
