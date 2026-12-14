// passages.js — splits documents into numbered passages so the AI can cite them.
//
// How citations work:
//   1. Each document is cut into passages of roughly a paragraph (splitIntoPassages).
//   2. Every passage in the thread gets a number, and the AI is told:
//      "cite passages like [3]" (buildSourcesPrompt).
//   3. When a reply comes back, we find the [3]-style markers (findCitations)
//      and turn them into clickable citations on screen.
//
// Nothing here touches the screen or the AI directly, which keeps it easy to test.

const TARGET_PASSAGE_CHARS = 600; // longest a passage usually gets
const MIN_PASSAGE_CHARS = 80;     // shorter paragraphs (like headings) join the next one

// Version 2 of the cutting rules also starts a new passage at lines that begin with a
// clause number ("2.1 …"), a timestamp ("15:30 - …") or a Markdown heading ("## …"), so
// each policy clause and each log entry can be cited on its own. Documents attached
// before version 2 keep version 1, so the citations saved in old answers still line up.
export const CURRENT_SPLIT_VERSION = 2;

// Characters a document could use to reorder or hide text in the prompt (bidi
// overrides, zero-width, BOM). Never present in normal text, so stripping them
// changes nothing for a real document but blocks stealth prompt injection.
const FORMAT_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u0080-\u009F\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g;
function sanitizePassageText(text) {
  return String(text ?? "").replace(FORMAT_CHARS, "").replace(/\s+/g, " ");
}
const STRUCTURE_LINE = /\n(?=\s*(?:\d+(?:\.\d+)+\s|\d{1,2}:\d{2}\s*[-–—]|#{1,6}\s))/g;

/**
 * Cut a document's text into passages.
 * PDF text has a "\f" (form feed) between pages, so we can say which page a passage is on.
 *
 * @param {string} text
 * @param {number} [version]  Which cutting rules to use (see CURRENT_SPLIT_VERSION).
 * @returns {Array<{index: number, page: number | null, start: number, end: number, text: string}>}
 *          start/end are character positions in `text`, used to highlight the passage later.
 */
export function splitIntoPassages(text, version = CURRENT_SPLIT_VERSION) {
  const passages = [];
  const pageTexts = text.split("\f");
  const hasPages = pageTexts.length > 1;
  let pageStart = 0;

  pageTexts.forEach((pageText, pageIndex) => {
    // Where we can cut: at paragraph breaks (best, so each section gets its own
    // number, which helps small models cite the right one) or at sentence ends.
    const endsOf = (pattern) => [...pageText.matchAll(pattern)].map((m) => m.index + m[0].length);
    const paragraphCuts = endsOf(/\n\s*\n/g);
    if (version >= 2) paragraphCuts.push(...endsOf(STRUCTURE_LINE));
    paragraphCuts.sort((a, b) => a - b);
    const sentenceCuts = endsOf(/[.!?]["')\]]*\s+/g);

    let start = 0;
    while (start < pageText.length) {
      const limit = start + TARGET_PASSAGE_CHARS;
      const within = (p) => p > start && p <= limit;
      // 1. the first paragraph break that isn't too early,
      // 2. else the last sentence end that fits,
      // 3. else (one enormous sentence) the last space that fits.
      let end =
        paragraphCuts.find((p) => within(p) && p - start >= MIN_PASSAGE_CHARS) ??
        (limit >= pageText.length ? pageText.length : sentenceCuts.filter(within).pop());
      if (!end) end = pageText.lastIndexOf(" ", limit) > start ? pageText.lastIndexOf(" ", limit) : limit;

      const raw = pageText.slice(start, end);
      const trimmed = raw.trim();
      if (trimmed) {
        const from = pageStart + start + (raw.length - raw.trimStart().length);
        passages.push({
          index: passages.length,
          page: hasPages ? pageIndex + 1 : null,
          start: from,
          end: from + trimmed.length,
          text: trimmed,
        });
      }
      start = end;
    }
    pageStart += pageText.length + 1; // +1 for the "\f" we split on
  });

  return passages;
}

/** Where a passage is, like "p. 4" or "sheet 2" (empty for files without pages). */
export function passagePlace(passage, pageUnit = "page") {
  if (!passage.page) return "";
  return pageUnit === "sheet" ? `sheet ${passage.page}` : `p. ${passage.page}`;
}

/** A short human label for a passage, like: p. 4 · "The warehouse in Denver stores…" */
export function passageLabel(passage, pageUnit = "page") {
  const words = passage.text.replace(/\s+/g, " ").split(" ");
  const snippet = words.slice(0, 7).join(" ") + (words.length > 7 ? "…" : "");
  const place = passagePlace(passage, pageUnit);
  return (place ? `${place} · ` : "") + `“${snippet}”`;
}

/**
 * Build the instructions + numbered passages we send to the AI.
 *
 * Every passage of every document gets a number (the same number every time, so
 * citations stay stable). Small threads send everything. When the documents are
 * bigger than `budgetChars`, only the passages most relevant to the question are
 * sent (see rankPassages), plus each document's opening and any passages cited
 * recently, so follow-up questions still work.
 *
 * @param {Array<{id, name, text, pageUnit?, passages?}>} documents  In the order they were added.
 *        (`passages` can be passed in to skip re-splitting big documents.)
 * @param {object} [options]
 * @param {string} [options.query]  The question, used to pick relevant passages.
 * @param {number} [options.budgetChars]  Roughly how much passage text to send.
 * @param {Set<string> | null} [options.onlyDocIds]  Only show these documents (e.g. the source you linked).
 * @param {Set<string>} [options.mustInclude]  Passage keys ("docId#index") to always send.
 * @param {"answer" | "gaps"} [options.task]  "gaps" asks for policy-vs-practice gaps instead of a normal answer.
 * @param {{text: string}} [options.rulePack]  Domain rules from formatRulePack(), added to the instructions.
 * Documents may carry a `trustLabel` ("Authoritative", "Observed", "Experiential"); each of their
 * passages is then tagged with it, so the AI knows which sources say what *should* happen and
 * which record what *did* happen.
 * @returns {{ prompt: string, numbers: Object<string, {docId, index}>, shown: number, total: number }}
 *          `numbers` maps each passage number the AI sees to where that passage lives.
 */
export function buildSourcesPrompt(documents, {
  query = "", budgetChars = 24000, onlyDocIds = null, mustInclude = new Set(), task = "answer", rulePack = null,
} = {}) {
  // 1. Number every passage in the thread (documents in the order they were added).
  const all = [];
  let n = 0;
  for (const doc of documents) {
    for (const passage of doc.passages ?? splitIntoPassages(doc.text)) {
      n += 1;
      if (!onlyDocIds || onlyDocIds.has(doc.id)) all.push({ n, doc, passage, key: `${doc.id}#${passage.index}` });
    }
  }

  // 2. Choose what to send.
  const totalChars = all.reduce((sum, c) => sum + c.passage.text.length, 0);
  let chosen;
  if (totalChars <= budgetChars) {
    chosen = all; // it all fits
  } else {
    const picked = new Set();
    let used = 0;
    const take = (c) => {
      if (picked.has(c) || used + c.passage.text.length > budgetChars) return;
      picked.add(c);
      used += c.passage.text.length;
    };
    all.filter((c) => mustInclude.has(c.key)).forEach(take);   // cited recently
    all.filter((c) => c.passage.index === 0).forEach(take);    // each document's opening
    rankPassages(all, query).forEach(take);                    // best matches for the question
    chosen = all.filter((c) => picked.has(c));                 // back in document order
  }

  // 3. Write it out, grouped by document.
  const numbers = {};
  const sections = [];
  for (const doc of documents) {
    const lines = chosen
      .filter((c) => c.doc === doc)
      .map((c) => {
        numbers[c.n] = { docId: doc.id, index: c.passage.index };
        const place = c.passage.page ? ` (${doc.pageUnit === "sheet" ? "sheet" : "page"} ${c.passage.page})` : "";
        const label = TRUST_LABELS[doc.trustLabel] ? ` [${doc.trustLabel}]` : "";
        return `[${c.n}]${label}${place} ${sanitizePassageText(c.passage.text)}`;
      });
    const kind = TRUST_LABELS[doc.trustLabel] ? ` — ${doc.trustLabel}: ${TRUST_LABELS[doc.trustLabel]}` : "";
    if (lines.length > 0) sections.push(`Document: "${doc.name}"${kind}\n${lines.join("\n")}`);
  }

  const partial = chosen.length < all.length
    ? `\n\n(These are the passages most relevant to the question, not the whole documents.)`
    : "";

  const labelled = documents.some((d) => TRUST_LABELS[d.trustLabel]);
  const trustNote = labelled
    ? `\n\nEach passage is tagged with where its authority comes from: ` +
      Object.entries(TRUST_LABELS).map(([name, meaning]) => `[${name}] = ${meaning}`).join("; ") +
      `. Keep them apart: a log shows what happened, not what the rule is.`
    : "";
  const rules = rulePack?.text ? `\n\n${rulePack.text}` : "";
  const intro = task === "gaps"
    ? "You are Threadline, an organizational intelligence assistant. You compare what policies require with what actually happened."
    : "You are Threadline, an assistant that answers questions using the user's documents.";
  const job = task === "gaps"
    ? `Go through every [Authoritative] passage one by one and check it against every [Observed] passage. ` +
      `Using only the numbered passages above, identify:\n` +
      `1. Each gap where [Observed] practice deviates from an [Authoritative] requirement. ` +
      `Cite at least one [Observed] passage AND the [Authoritative] passage it breaks.\n` +
      `2. What triggered each deviation (for example surge, weather, staffing), citing the passage that shows it.\n` +
      `3. The roles affected and the downstream risk.\n` +
      `If practice matches policy, say that no gap was detected. Do not invent requirements or events.`
    : `Answer using the numbered passages above.`;

  // The rules go AFTER the documents: small models follow what they read last best.
  const prompt =
    `${intro}\n\n` +
    sections.join("\n\n") + partial + trustNote +
    `\n\n${job} After each sentence that uses a passage, ` +
    `write that passage's number in square brackets, like [2]. Every fact from the documents ` +
    `needs a citation. Check the number matches the passage you used. ` +
    `If the documents don't cover the question, say so plainly instead of guessing.` +
    rules; // house rules go last: small models follow what they read last most closely

  return { prompt, numbers, shown: chosen.length, total: all.length };
}

// ---------- Trust labels ----------
// What kind of authority a source has. Labels are set per document; its passages inherit it.
// ("Inferred" and "Suggested" from the methodology describe the AI's *output*, so they
// aren't labels you'd put on a source document.)
export const TRUST_LABELS = {
  Authoritative: "what should happen (policies, SOPs, standards, regulations)",
  Observed: "what did happen (logs, incident reports, audits, minutes)",
  Experiential: "what people say (interviews, notes, commentary)",
};

/**
 * Suggest a trust label from a file's name, then its opening text. Returns null if unsure,
 * so the person can choose. It's only a starting guess: always let the person change it.
 */
export function guessTrustLabel(name, text = "") {
  const readable = (s) => s.replace(/[_\-.]+/g, " ");
  for (const [label, pattern] of TRUST_PATTERNS) if (pattern.test(readable(name))) return label;
  // A spreadsheet or data file is almost always a record of what happened. Its opening
  // text is column names, where "Notes" or "Comments" would wrongly suggest Experiential.
  if (DATA_FILE.test(name)) return "Observed";
  for (const [label, pattern] of TRUST_PATTERNS) if (pattern.test(text.slice(0, 400))) return label;
  return null;
}
const TRUST_PATTERNS = [
  ["Authoritative", /\b(policy|policies|sop|procedure|standard|guideline|regulation|protocol|bylaw|code of)\b|document id:\s*(pol|sop)/i],
  ["Observed", /\b(log|logs|report|incident|near[- ]?miss|audit|minutes|handover|shift|census|inspection|tracker)\b/i],
  ["Experiential", /\b(interview|transcript|notes|feedback|survey|comment|comments|debrief)\b/i],
];
const DATA_FILE = /\.(xlsx|xls|csv|tsv|json|log)$/i;

/**
 * Whether a conversation's sources are ready for Find gaps, and what's missing if not.
 * Find gaps compares what Authoritative sources require with what Observed ones show, so it
 * needs one of each. `doubtful` lists Authoritative sources that don't read like a policy
 * (neither their name nor their opening says policy, procedure, standard and so on): a
 * README or data dictionary labelled as the policy makes every "gap" about the data itself.
 *
 * @param {Array<{name: string, trustLabel?: string|null, text?: string}>} documents
 * @returns {{ state: "none"|"ready"|"needs-labels"|"needs-policy"|"needs-records",
 *             unlabelled: string[], doubtful: string[] }}
 */
export function gapReadiness(documents) {
  const docs = documents ?? [];
  const labelled = (label) => docs.filter((d) => d.trustLabel === label);
  const unlabelled = docs.filter((d) => !(d.trustLabel in TRUST_LABELS)).map((d) => d.name);
  const authorityPattern = TRUST_PATTERNS[0][1];
  const doubtful = labelled("Authoritative")
    .filter((d) => !authorityPattern.test(d.name.replace(/[_\-.]+/g, " ")) && !authorityPattern.test((d.text ?? "").slice(0, 1500)))
    .map((d) => d.name);
  const hasPolicy = labelled("Authoritative").length > 0;
  const hasRecords = labelled("Observed").length > 0;
  let state;
  if (docs.length === 0) state = "none";
  else if (hasPolicy && hasRecords) state = "ready";
  else if (unlabelled.length > 0) state = "needs-labels";
  else if (!hasPolicy) state = "needs-policy";
  else state = "needs-records";
  return { state, unlabelled, doubtful };
}

/**
 * The note under an answer that saw only part of its sources. The AI is sent the passages
 * that best match the question (about 4,500 words), so on a large file it sees a sliver:
 * 0.3% of a 7 MB log in the review of 2026-12-05. Its "patterns" then come from a few rows.
 * @returns {string|null}  null when it saw everything.
 */
export function coverageNote({ shown, total } = {}) {
  if (!Number.isFinite(shown) || !Number.isFinite(total) || total <= 0 || shown >= total) return null;
  const n = (x) => x.toLocaleString("en-US");
  const share = shown / total < 0.01 ? "under 1%" : `${Math.round((shown / total) * 100)}%`;
  return `This answer saw ${n(shown)} of ${n(total)} passages from the sources (${share}): the ones that best ` +
    `match the question. It can miss patterns across a whole file, such as trends over time.`;
}

// ---------- Domain rule packs (from domain_rules.json) ----------
/**
 * Turn one domain's saved rules into short instructions for the AI.
 * The store looks like: { "Healthcare": { acronyms: {CTAS: "…"}, user_overrides: [{pattern, action, weight}] } }.
 * Malformed entries are skipped, long text is trimmed, and only the `maxRules` highest-weight
 * overrides are used (every rule costs room in the prompt).
 *
 * @returns {{ text: string, applied: Array<{pattern, action}> }}  `applied` lists the rules used,
 *          so the interface can show which house rules shaped an answer.
 */
export function formatRulePack(domain, store, { maxRules = 12 } = {}) {
  const pack = store?.[domain];
  if (!domain || !pack || typeof pack !== "object") return { text: "", applied: [] };
  const clean = (v) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, 300);

  const acronyms = Object.entries(pack.acronyms ?? {})
    .filter(([short, long]) => clean(short) && clean(long))
    .slice(0, 40)
    .map(([short, long]) => `- ${clean(short)} = ${clean(long)}`);

  const applied = (Array.isArray(pack.user_overrides) ? pack.user_overrides : [])
    .map((r) => ({ pattern: clean(r?.pattern), action: clean(r?.action), weight: Number(r?.weight) || 0 }))
    .filter((r) => r.pattern && r.action && r.weight > 0)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, maxRules);

  const parts = [];
  if (acronyms.length) parts.push(`${clean(domain)} terms:\n${acronyms.join("\n")}`);
  if (applied.length) {
    parts.push(
      `House rules for ${clean(domain)}, set by the user. When a situation matches a rule, apply it and ` +
        `use the rule's wording (for example "Classified as: …") in your answer:\n` +
        applied.map((r) => `- When: ${r.pattern} → ${r.action}`).join("\n")
    );
  }
  return { text: parts.join("\n\n"), applied: applied.map(({ pattern, action }) => ({ pattern, action })) };
}

/**
 * Evidence you can check, instead of a confidence score: how many distinct passages of each
 * trust label a reply cites. A gap claim that cites no Observed passage, or no Authoritative
 * one, isn't supported by both sides.
 * @returns {{ Authoritative: number, Observed: number, Experiential: number, Unlabelled: number }}
 */
export function citationEvidence(reply, numbers, trustLabelOf) {
  const counts = { Authoritative: 0, Observed: 0, Experiential: 0, Unlabelled: 0 };
  const seen = new Set();
  for (const c of findCitations(reply)) {
    for (const n of c.numbers) {
      const ref = numbers[n];
      if (!ref || seen.has(n)) continue;
      seen.add(n);
      const label = trustLabelOf(ref.docId);
      counts[label in counts ? label : "Unlabelled"] += 1;
    }
  }
  return counts;
}

/**
 * Check a gap analysis claim by claim. The telltale sign of an invented gap is a claim
 * that cites a requirement ([Authoritative]) but no evidence of what happened ([Observed]).
 * Those are returned, so the interface can mark them "unsupported".
 * Not flagged: claims citing only [Observed] passages (triggers and risks rightly cite just
 * the log), and "no gap was detected" statements (which rightly cite just the policy).
 * @returns {Array<{claim: string, missing: "Observed"}>}
 */
export function unsupportedGapClaims(reply, numbers, trustLabelOf) {
  const problems = [];
  for (const claim of splitClaims(reply)) {
    if (/\bno (gap|deviation)s?\b|\bnot (detected|found)\b|\bno .{0,40}\b(detected|identified)\b/i.test(claim)) continue;
    const labels = new Set(
      findCitations(claim).flatMap((c) => c.numbers).map((n) => numbers[n] && trustLabelOf(numbers[n].docId))
    );
    if (labels.has("Authoritative") && !labels.has("Observed")) problems.push({ claim, missing: "Observed" });
  }
  return problems;
}

/**
 * An answer's separate claims: its paragraphs and list items that cite something.
 * A list item keeps the items nested under it, so a finding written as
 *   1. Weekend waits
 *      - Requirement: … [4]
 *      - What happened: … [7]
 * is one claim citing both sides, not a requirement with no evidence followed by
 * evidence with no requirement (review of 2026-12-05: 5 of 10 claims were wrongly
 * marked "unsupported" that way).
 */
export function splitClaims(reply) {
  const marker = /^\s*(?:[-*•]|\d+[.)])\s/;
  const claims = [];
  let current = null; // { lines, isItem }
  let afterBlank = false;
  for (const line of reply.split("\n")) {
    if (!line.trim()) {
      afterBlank = true;
      continue;
    }
    const indent = line.length - line.trimStart().length;
    const isItem = marker.test(line);
    const underItem = indent >= 2 && current?.isItem; // a nested item, or more text of the item
    const startsNew =
      !current ||
      (isItem && indent < 2) ||        // a new top-level item
      (isItem && !current.isItem) ||   // a list starting after a paragraph
      (afterBlank && !underItem);      // a new paragraph
    if (startsNew) claims.push((current = { lines: [], isItem }));
    current.lines.push(line);
    afterBlank = false;
  }
  return claims
    .map((c) => c.lines.join("\n").trim())
    .filter((c) => findCitations(c).length > 0 && !/^(\s*\[\d+\]\s*)+$/.test(c)); // skip bare "[2] [3]" lines
}

/**
 * Apply house rules in code, rather than trusting the AI to follow them.
 * A rule matches a claim when enough of the rule's words appear in the claim plus the
 * passages it cites: at least 2 words, and at least 40% of the rule's words.
 * (Checking the cited passages too means a rule about "resuscitation" matches when the
 * log entry says it, even if the AI's sentence doesn't repeat the word.)
 *
 * @param {Array<{pattern, action}>} rules  From formatRulePack(...).applied.
 * @param {(n: number) => string} passageTextOf  The text of cited passage number n.
 * @returns {Array<{claim: string, pattern: string, action: string, matched: string[]}>}
 */
export function matchHouseRules(reply, rules, passageTextOf) {
  const matches = [];
  for (const claim of splitClaims(reply)) {
    const cited = findCitations(claim).flatMap((c) => c.numbers).map(passageTextOf).join(" ");
    const present = new Set(words(`${stripCitations(claim)} ${cited}`));
    for (const rule of rules) {
      const ruleWords = [...new Set(words(rule.pattern))];
      const matched = ruleWords.filter((w) => present.has(w));
      if (matched.length >= 2 && matched.length / ruleWords.length >= 0.4) {
        matches.push({ claim, pattern: rule.pattern, action: rule.action, matched });
      }
    }
  }
  return matches;
}

// ---------- Finding the passages that match a question ----------
// BM25, a standard way search engines rank text: a passage scores higher when it
// contains the question's words, especially rare ones (a word that appears in every
// passage, like "policy", counts for little; "weekend" counts for a lot).

const STOP_WORDS = new Set((
  "a an and are as at be been but by can could did do does for from had has have how i if in into is it " +
  "its me my no not of on or our so than that the their them then there these they this those to was we " +
  "were what when where which who why will with would you your about any all also after before between " +
  "document documents passage passages please tell explain show find should take need use get give make " +
  "know say says said like just more most some such very"
).split(" "));

export function words(text) {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? [])
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w))
    .map((w) => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w)); // "reviews" → "review"
}

/** Passages ordered best match first. With no useful words in the query, earlier passages come first. */
export function rankPassages(candidates, query) {
  const queryList = words(query);
  const queryWords = [...new Set(queryList)];
  // Neighbouring words in the question ("chest pain", "red flags") score extra when
  // they also appear side by side in a passage.
  const pairs = [...new Set(queryList.slice(1).map((w, i) => `${queryList[i]} ${w}`))];
  if (queryWords.length === 0) return [...candidates].sort((a, b) => a.passage.index - b.passage.index);

  const docsWords = candidates.map((c) => words(c.passage.text));
  const averageLength = docsWords.reduce((sum, w) => sum + w.length, 0) / (docsWords.length || 1);
  const containing = Object.fromEntries(
    queryWords.map((q) => [q, docsWords.filter((w) => w.includes(q)).length])
  );
  const k1 = 1.2;
  const b = 0.75;
  const rarity = (q) => Math.log(1 + (candidates.length - containing[q] + 0.5) / (containing[q] + 0.5));
  const scored = candidates.map((c, i) => {
    const w = docsWords[i];
    let score = 0;
    for (const q of queryWords) {
      const count = w.filter((x) => x === q).length;
      if (count === 0) continue;
      score += rarity(q) * ((count * (k1 + 1)) / (count + k1 * (1 - b + (b * w.length) / averageLength)));
    }
    if (score > 0 && pairs.length > 0) {
      const joined = ` ${w.join(" ")} `;
      for (const pair of pairs) {
        if (joined.includes(` ${pair} `)) score += pair.split(" ").reduce((sum, q) => sum + rarity(q), 0);
      }
    }
    return { c, score };
  });
  return scored.filter((s) => s.score > 0).sort((x, y) => y.score - x.score).map((s) => s.c);
}

/** A short reminder added to the user's latest question (small models forget the rules). */
export const CITE_REMINDER = "\n\n(Cite passage numbers like [2].)";

// Matches [3], [3, 5], [3][5] (as two matches) and [Passage 3]. It skips Markdown
// links like [3](https://…) because a link has "(" straight after the "]".
const CITATION_PATTERN = /\[(?:passages?\s*)?(\d+(?:\s*[,;]\s*\d+)*)\](?!\()/gi;

/**
 * Find citation markers in a reply.
 * @param {string} text
 * @returns {Array<{match: string, at: number, numbers: number[]}>}
 */
export function findCitations(text) {
  return [...text.matchAll(CITATION_PATTERN)].map((m) => ({
    match: m[0],
    at: m.index,
    numbers: m[1].split(/[,;]/).map((s) => Number(s.trim())),
  }));
}

/** Remove citation markers, e.g. before re-sending an old answer (its numbers may not apply any more). */
export function stripCitations(text) {
  return text.replace(/\s?\[(?:passages?\s*)?\d+(?:\s*[,;]\s*\d+)*\](?!\()/gi, "");
}

/**
 * Run `fn` on the parts of a Markdown reply outside code (``` blocks and `inline` spans),
 * so "rows[0]" in a code example is never read as a citation.
 */
function outsideCode(text, fn) {
  return String(text).split(/(```[\s\S]*?(?:```|$)|`[^`\n]*`)/).map((part, i) => (i % 2 ? part : fn(part))).join("");
}

/**
 * Citation numbers in a reply that weren't among the passages sent with the question: the
 * model made them up. In order, each once. Markers inside code are not counted.
 * @param {string} reply
 * @param {Record<number, unknown>} sent  The passage numbers sent (or, for a saved reply, the
 *   citations saved with it: every cited number that was sent is saved).
 * @returns {number[]}
 */
export function madeUpCitations(reply, sent) {
  const out = [];
  outsideCode(reply ?? "", (part) => {
    for (const c of findCitations(part)) for (const n of c.numbers) if (!(n in sent) && !out.includes(n)) out.push(n);
    return part;
  });
  return out;
}

/**
 * Mark made-up citation numbers so they can't pass for real ones. In a marker that mixes real
 * and made-up numbers ("[1, 7]"), the real ones stay a normal marker ("[1]") for
 * replaceCitations, and each made-up one becomes `markMadeUp(n)`. Nothing else changes.
 * @param {string} text
 * @param {number[]} madeUp  From madeUpCitations.
 * @param {(n: number) => string} markMadeUp
 */
export function markMadeUpCitations(text, madeUp, markMadeUp) {
  if (!madeUp?.length) return text;
  const fake = new Set(madeUp);
  return outsideCode(text, (part) => part.replace(CITATION_PATTERN, (whole, list) => {
    const numbers = list.split(/[,;]/).map((x) => Number(x.trim()));
    if (!numbers.some((n) => fake.has(n))) return whole;
    const real = numbers.filter((n) => !fake.has(n));
    return (real.length ? `[${real.join(", ")}]` : "") + numbers.filter((n) => fake.has(n)).map(markMadeUp).join("");
  }));
}

/** The warning shown with a reply that cites sources that don't exist. */
export function madeUpWarning(count) {
  return `This answer cites ${count === 1 ? "1 source that doesn't" : `${count} sources that don't`} exist (marked \u201cno such source\u201d). Check those sentences before relying on them.`;
}

/**
 * Replace citation markers with the output of `makeMarker(number)`, in one pass.
 * Numbers the AI made up (not in `known`) are left as plain text.
 */
export function replaceCitations(text, known, makeMarker) {
  return text.replace(CITATION_PATTERN, (whole, list) => {
    const numbers = list.split(/[,;]/).map((s) => Number(s.trim()));
    if (!numbers.every((num) => num in known)) return whole;
    return numbers.map(makeMarker).join("");
  });
}
