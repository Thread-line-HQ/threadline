// records.js — reading operational records and checking triggers (Layer 1).
//
// Everything here is plain code, no AI: it reads CSV/JSON records, works out which
// hours break the domain's trigger thresholds (from domain_rules.json), groups them
// into time windows, and finds the incident/complaint records near each window.
// Only when a trigger fires does the (slower) AI pipeline run.
//
// Systems, not people: records describe flows, queues, capacity and events. There
// are no fields about individuals, and nothing here scores anyone.

const FLOW_TYPES = new Set(["emr_flow", "permit_log"]);
const QUALITATIVE_TYPES = new Set(["incident_report", "complaint", "near_miss"]);
const TWO_HOURS = 2 * 60 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;
export const MAX_RECORD_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export const isQualitative = (r) => QUALITATIVE_TYPES.has(r.source_type);
export const isPolicy = (r) => r.source_type === "policy";
// Flow records are rows of numbers: the two known kinds, or (for a domain added later, with
// its own kind of log) any record that isn't a policy, incident, complaint or near-miss and
// has no text. Text records in every domain use incident_report, complaint or near_miss.
export const isFlow = (r) =>
  FLOW_TYPES.has(r.source_type) || (!isPolicy(r) && !isQualitative(r) && typeof r.text !== "string");

// Plain-language names for source types (for cards and badges).
export const SOURCE_TYPE_NAMES = {
  emr_flow: "EMR flow export",
  permit_log: "permit log",
  incident_report: "incident report",
  complaint: "complaint",
  near_miss: "near-miss report",
  policy: "policy",
  // Customer triggers add their own record kinds here at load (withCustomerTriggers).
};

// ---------- Reading files ----------

/**
 * Turn one file into records. CSV: one record per row. JSON: one record (or a list).
 * Numbers in CSV become numbers; "true"/"false" become true/false. Each record keeps
 * the file it came from. Derived metrics (like permits per inspector) are added here.
 */
export function parseRecordFile(fileName, text) {
  if (text.length > MAX_RECORD_FILE_BYTES) {
    throw new Error(`"${fileName}" is too large to read as records (limit ${MAX_RECORD_FILE_BYTES / 1024 / 1024} MB).`);
  }
  let records;
  if (fileName.toLowerCase().endsWith(".csv")) {
    records = parseCsv(text);
  } else if (fileName.toLowerCase().endsWith(".json")) {
    let data;
    try { data = JSON.parse(text); } catch (e) { throw new Error(`"${fileName}" isn't valid JSON: ${e.message}`); }
    records = Array.isArray(data) ? data : [data];
  } else {
    throw new Error(`"${fileName}" isn't a CSV or JSON record file.`);
  }
  for (const r of records) {
    if (!r.source_id || !r.source_type || !r.timestamp) {
      throw new Error(`A record in "${fileName}" is missing source_id, source_type or timestamp.`);
    }
    r.file = fileName;
    addDerivedMetrics(r);
  }
  return records;
}

// A simple CSV reader for our record files: a header row, then one row per record.
// Handles quoted values containing commas ("a, b").
export function parseCsv(text) {
  const lines = text.replace(/\r/g, "").split("\n").filter((l) => l.trim());
  if (lines.length === 0) return []; // an empty file: no header, no rows, no crash
  const split = (line) => {
    const cells = [];
    let cell = "";
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"' && line[i + 1] === '"' && quoted) { cell += '"'; i++; }
      else if (ch === '"') quoted = !quoted;
      else if (ch === "," && !quoted) { cells.push(cell); cell = ""; }
      else cell += ch;
    }
    cells.push(cell);
    return cells.map((c) => c.trim());
  };
  const header = split(lines[0]);
  return lines.slice(1).map((line) => {
    const cells = split(line);
    return Object.fromEntries(header.map((name, i) => [name, typed(cells[i] ?? "")]));
  });
}

const typed = (v) => (v === "true" ? true : v === "false" ? false : v !== "" && !isNaN(Number(v)) ? Number(v) : v);

// Metrics worked out from others. Energy triggers use "permits per inspector".
function addDerivedMetrics(r) {
  if (typeof r.active_permits === "number" && typeof r.inspectors_on_duty === "number" && r.inspectors_on_duty > 0) {
    r.permits_per_inspector = Math.round((r.active_permits / r.inspectors_on_duty) * 100) / 100;
  }
}

/** A field name as words: "room_to_physician_minutes" → "Room to physician minutes". */
export const fieldName = (key) => key.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

/**
 * A record file as readable text (for "Discuss in a thread"): one paragraph per record,
 * naming each field, e.g. "Timestamp: 2026-09-20T15:00; Bed occupancy: 0.93; …".
 * Returns the text and the trust label for the chat's source-type picker.
 */
export function recordFileAsText(fileName, raw) {
  const records = parseRecordFile(fileName, raw);
  const skip = new Set(["file", "synthetic", "text", "title"]);
  const paragraphs = records.map((r) => {
    const fields = Object.entries(r).filter(([k]) => !skip.has(k)).map(([k, v]) => `${fieldName(k)}: ${v}`).join("; ");
    return [r.title, r.text, fields].filter(Boolean).join("\n");
  });
  return {
    text: `Synthetic records from ${fileName}\n\n${paragraphs.join("\n\n")}`,
    trustLabel: records.every(isPolicy) ? "Authoritative" : "Observed",
  };
}

// ---------- Triggers ----------

const compare = (a, op, b) => (op === ">" ? a > b : op === ">=" ? a >= b : op === "<" ? a < b : op === "<=" ? a <= b : a === b);
const conditionHolds = (record, c) => typeof record[c.metric] === "number" && compare(record[c.metric], c.op, c.value);

/**
 * Check every flow record against the domain's triggers and group the hours that fire
 * into windows (consecutive hours at the same location).
 *
 * @param {Array} records  All records (only flow records are checked).
 * @param {object} rules   The whole domain_rules.json.
 * @returns {Array<{domain, pattern_type, location, start, end, flowRecords}>}
 */
export function findTriggeredWindows(records, rules) {
  const windows = [];
  for (const [domain, pack] of Object.entries(rules)) {
    for (const trigger of pack.triggers ?? []) {
      const firing = records
        .filter((r) => r.domain === domain && r.source_type === trigger.source_type)
        .filter((r) => trigger.all.every((c) => conditionHolds(r, c)))
        .sort((a, b) => time(a) - time(b));
      for (const r of firing) {
        const open = windows.find(
          (w) => w.pattern_type === trigger.pattern_type && w.location === r.location && time(r) - time(w.flowRecords.at(-1)) <= ONE_HOUR
        );
        if (open) {
          open.flowRecords.push(r);
          open.end = r.timestamp;
        } else {
          windows.push({ domain, pattern_type: trigger.pattern_type, location: r.location, start: r.timestamp, end: r.timestamp, flowRecords: [r] });
        }
      }
    }
  }
  return windows;
}

// ---------- Triggers the customer added ("Watch in Signals") ----------
// docs/specs/2026-12-05-chat-to-signals.md. The shipped triggers come from the packaged
// domain_rules.json and are replaced on every start (mergePackagedRules, src/storage.js); the
// customer's own are kept in each domain's user_triggers, which that merge leaves alone. At load
// they're added to the domain's triggers, so everything that reads triggers (this file's
// findTriggeredWindows, the pipeline, the numbers check) treats them alike. They're marked
// added_by_customer, and saving strips them out of triggers again (withoutCustomerTriggers).

export const isCustomerTrigger = (t) => t?.added_by_customer === true;
const TRIGGER_OPS = new Set([">", ">=", "<", "<="]);
export const MAX_TRIGGER_NAME = 80;

/**
 * Add each domain's customer triggers (not removed) to its triggers, after the shipped ones, in
 * place. Running it again changes nothing. Also names their record kinds for the screens.
 * @returns {object} The same rules.
 */
export function withCustomerTriggers(rules) {
  for (const pack of Object.values(rules ?? {})) {
    if (!pack || typeof pack !== "object") continue;
    const own = (pack.user_triggers ?? []).filter((t) => !t.removed);
    for (const t of own) {
      t.added_by_customer = true;
      if (t.source_name) SOURCE_TYPE_NAMES[t.source_type] ??= t.source_name;
    }
    const shipped = (pack.triggers ?? []).filter((t) => !isCustomerTrigger(t));
    if (own.length || pack.triggers) pack.triggers = [...shipped, ...own];
  }
  return rules;
}

/** A copy of the rules to save: triggers hold only the shipped ones (user_triggers keeps the rest). */
export function withoutCustomerTriggers(rules) {
  const copy = structuredClone(rules ?? {});
  for (const pack of Object.values(copy)) {
    if (pack && Array.isArray(pack.triggers)) pack.triggers = pack.triggers.filter((t) => !isCustomerTrigger(t));
  }
  return copy;
}

/**
 * What's wrong with a trigger the customer is adding or changing, in words; empty if nothing.
 * One condition, on a number, with a name no other trigger in the domain uses.
 */
export function triggerProblems(trigger, pack) {
  const problems = [];
  const name = String(trigger?.pattern_type ?? "").trim();
  if (!name) problems.push("Give the pattern a name.");
  else if (name.length > MAX_TRIGGER_NAME) problems.push(`Keep the name under ${MAX_TRIGGER_NAME} characters.`);
  const clash = (pack?.triggers ?? []).concat(pack?.user_triggers ?? [])
    .some((t) => t !== trigger && (trigger?.id === undefined || t.id !== trigger.id) && !t.removed &&String(t.pattern_type).trim().toLowerCase() === name.toLowerCase());
  if (name && clash) problems.push(`"${name}" is already the name of a trigger here. Choose another name.`);
  if (!trigger?.source_type) problems.push("The trigger needs the kind of records it watches.");
  const [c, ...more] = trigger?.all ?? [];
  if (!c || more.length) problems.push("A trigger you add has one condition.");
  else {
    if (!c.metric) problems.push("Choose the number column to watch.");
    if (!TRIGGER_OPS.has(c.op)) problems.push("Choose above or below.");
    if (typeof c.value !== "number" || !Number.isFinite(c.value)) problems.push("The value must be a number.");
  }
  return problems;
}

/** The customer trigger behind a pattern in a domain (by its name, or a name it had), or null. */
export function customerTriggerFor(rules, domain, patternType) {
  return (rules?.[domain]?.user_triggers ?? []).find((t) => t.pattern_type === patternType || (t.earlier_names ?? []).includes(patternType)) ?? null;
}

/** Incident, complaint and near-miss records at the same location within ±2 hours of a window. */
export function qualitativeNear(window, records) {
  const from = time({ timestamp: window.start }) - TWO_HOURS;
  const to = time({ timestamp: window.end }) + TWO_HOURS;
  return records.filter((r) => isQualitative(r) && r.location === window.location && time(r) >= from && time(r) <= to);
}

/** The domain's policies at that location (or with no location). */
export function policiesFor(domain, location, records) {
  return records.filter((r) => isPolicy(r) && r.domain === domain && (!r.location || r.location === location));
}

/**
 * Which of the domain's safety-relevant conditions show up in these records?
 * A condition is either a metric threshold (checked on flow records) or groups of
 * words that must all appear (one word from each group) in one sentence of a record's text
 * (see textDescribes). A sentence that only mentions the condition negated ("work was not
 * started before zero-energy verification") is not a hit; with { withNegated: true } those
 * records are returned too, so a screen can show them, but they never count as a hit.
 * @returns {Array<{id, label, source_ids}>}  The hits; with { withNegated: true },
 *          { hits, negated }, both in that shape.
 */
export function safetyConditionsIn(records, pack, { withNegated = false } = {}) {
  const hits = [];
  const negated = [];
  for (const condition of pack.safety_relevant_conditions ?? []) {
    const matching = [];
    const negatedOnly = [];
    for (const r of records) {
      if (condition.metric) {
        if (conditionHolds(r, condition)) matching.push(r);
        continue;
      }
      // Title and text on separate lines, so each is its own sentence.
      const found = sentenceMatch(`${r.title ?? ""}\n${r.text ?? ""}`, condition);
      if (found === "hit") matching.push(r);
      else if (found === "negated") negatedOnly.push(r);
    }
    if (matching.length > 0) hits.push({ id: condition.id, label: condition.label, source_ids: matching.map((r) => r.source_id) });
    if (negatedOnly.length > 0) negated.push({ id: condition.id, label: condition.label, source_ids: negatedOnly.map((r) => r.source_id) });
  }
  return withNegated ? { hits, negated } : hits;
}

/**
 * Is this record a good-catch report: one that calls itself a "good catch" (in its title or text)?
 * A good catch is a hazard noticed and stopped, so it never supports a pattern of that hazard
 * happening (founder, 2026-11-05 and 2026-12-05). Words, not meaning.
 */
export const isGoodCatch = (record) => /\bgood[\s-]+catch(es)?\b/i.test(`${record?.title ?? ""}\n${record?.text ?? ""}`);

/**
 * Does this wording mention the condition? One word from each of its word groups, all in the same
 * sentence (see sentenceMatch). Words, not meaning. Used for the model's own wording
 * (safetyConditionsClaimedBy), where a negated mention still counts: "Work was not started before
 * zero-energy verification" is about the condition, so the record it cites must describe it. That
 * keeps a good-catch report out of support (founder's decision, 2026-11-05; tests/pipeline.test.js,
 * the two "known limit" tests). Records are judged by safetyConditionsIn, where it doesn't count.
 */
function textDescribes(text, condition) {
  return sentenceMatch(text, condition) !== null;
}

// A negation word: "not", "no", "never", "without", "cannot", and "n't" forms ("wasn't", "didn't").
const isNegation = (word) => /^(not|no|never|without|cannot)$/.test(word) || /n['’]t$/.test(word);
const NEGATION_REACH = 3; // words before a matched word
// Words (letters and digits, with ' or - inside, as in "didn't" and "zero-energy").
const WORDS = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;

/**
 * How the text mentions a word-based condition: "hit", "negated" or null.
 *  - Sentence by sentence (split at . ! ? followed by a space, and at line breaks): all the
 *    condition's word groups must match in the same sentence.
 *  - A matched word is negated when a negation word comes within three words before it, unless
 *    that negation is itself part of the condition's own words ("no available", "no monitored").
 *    The three words don't reach back past a comma, semicolon, colon or dash, so "No injuries;
 *    crew started work before zero-energy verification" is still a hit.
 *  - A group counts when one of its matches isn't negated. A sentence where every group counts
 *    is a hit. One where every group matched but some only negated is a negated mention.
 * When in doubt this keeps the flag: any sentence that is a hit makes the whole text a hit.
 */
function sentenceMatch(text, condition) {
  const groups = (condition.text_groups ?? []).map((g) => g.map((w) => String(w).toLowerCase()).filter(Boolean));
  if (groups.length === 0) return null;
  let negated = false;
  for (const sentence of String(text ?? "").toLowerCase().split(/(?<=[.!?])\s+|\n+/)) {
    // Where each group's words appear in this sentence: [start, end] of each match.
    const found = groups.map((group) => group.flatMap((w) => placesOf(sentence, w)));
    if (found.some((places) => places.length === 0)) continue;
    const ownWords = found.flat();
    const negatedAt = ([at]) => {
      // The words just before the match, not reaching back past , ; : or a dash.
      const before = sentence.slice(0, at).split(/[,;:\u2013\u2014]|\s-\s/).at(-1);
      const start = at - before.length;
      return [...before.matchAll(WORDS)].slice(-NEGATION_REACH).some((m) => {
        const [a, b] = [start + m.index, start + m.index + m[0].length];
        return isNegation(m[0]) && !ownWords.some(([s, e]) => s <= a && b <= e);
      });
    };
    if (found.every((places) => places.some((p) => !negatedAt(p)))) return "hit";
    negated = true;
  }
  return negated ? "negated" : null;
}

// Every place a word appears in the text, as [start, end].
function placesOf(text, word) {
  const places = [];
  for (let at = text.indexOf(word); at !== -1; at = text.indexOf(word, at + 1)) places.push([at, at + word.length]);
  return places;
}

/**
 * The word-based safety-relevant conditions a finding's wording claims, matched the same way
 * safetyConditionsIn matches records. Metric conditions are left to the numbers check.
 */
export function safetyConditionsClaimedBy(text, pack) {
  return (pack.safety_relevant_conditions ?? []).filter((c) => !c.metric && c.text_groups?.length && textDescribes(text ?? "", c));
}

// ---------- Confidence, by the spec's own definition ----------

/**
 * The most confidence the cited evidence can support (spec, Prompt 1 rule 5):
 *   High   = at least two source types agree in more than one time window
 *            (read strictly: at least 2 windows that each have 2+ source types)
 *   Medium = two source types agree in one window
 *   Low    = one source type, or a single short window
 * @param {Array<Array>} citedRecordsByWindow  For each window, the records the model cited in it.
 */
export function maxConfidence(citedRecordsByWindow) {
  const agreeing = citedRecordsByWindow.filter((recs) => new Set(recs.map((r) => r.source_type)).size >= 2).length;
  if (agreeing >= 2) return "High";
  if (agreeing === 1) return "Medium";
  return "Low";
}

export const CONFIDENCE_ORDER = ["Low", "Medium", "High"];
export const lowerOf = (a, b) => (CONFIDENCE_ORDER.indexOf(a) <= CONFIDENCE_ORDER.indexOf(b) ? a : b);

// Timestamps like "2026-09-20T15:30" are read as local time.
export const time = (r) => new Date(r.timestamp).getTime();
