// historyWatch.js — the "things we are watching" sections of docs/eval-history/report.md.
// Each one counts across every saved scorecard and names the folders the cases came from. A count
// is only ever made from fields that were saved; stages from before a field existed are counted
// as "not recorded", never as zero.
import { stageRecords } from "./scorecardFiles.js";
import { consistency } from "./score.js";
import { NOT_RECORDED, pct } from "./historyRows.js";

const SHORT = { healthcare: "healthcare", healthcare_update: "update", energy: "energy" };
const LEVELS = ["Low", "Medium", "High"];
const esc = (v) => String(v).replace(/\|/g, "\\|").replace(/\n/g, " ");

export const mdTable = (headers, rows) => [
  `| ${headers.join(" | ")} |`,
  `| ${headers.map(() => "---").join(" | ")} |`,
  ...rows.map((r) => `| ${r.map(esc).join(" | ")} |`),
].join("\n");

/** "2026-11-27 (update runs 1, 3); 2026-11-28 (update run 2)" — where cases came from. */
export function foldersText(records) {
  if (records.length === 0) return "none";
  const byFolder = new Map();
  for (const r of records) {
    const stages = byFolder.get(r.folder) ?? new Map();
    stages.set(r.stage.packKey, [...(stages.get(r.stage.packKey) ?? []), r.run]);
    byFolder.set(r.folder, stages);
  }
  return [...byFolder].map(([folder, stages]) => {
    const parts = [...stages].map(([key, runs]) => `${SHORT[key] ?? key} run${runs.length > 1 ? "s" : ""} ${runs.join(", ")}`);
    return `${folder} (${parts.join("; ")})`;
  }).join("; ");
}

const logOf = (r) => r.threadRun?.log ?? [];
const sentence = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null;
};

// ---- 1. Confidence Low on the first answer (issue 14) ----

function lowConfidence(all, cards, hand) {
  const finished = all.filter((r) => !r.stage.error && r.stage.confidence);
  const firstSaved = all.filter((r) => LEVELS.includes(r.stage.verification?.confidence?.first));
  const lowBy = (pick) => all.filter((r) => pick(r.stage) === "Low");
  const firstLow = lowBy((s) => s.verification?.confidence?.first);
  const modelLow = lowBy((s) => s.verification?.confidence?.model);
  const keptLow = lowBy((s) => s.confidence);
  const keptLowFailedCheck = keptLow.filter((r) => r.stage.hard.some((c) => c.id === "acceptable_pattern_confidence" && !c.pass));
  const keptLowUnknownStart = keptLow.filter((r) => !firstSaved.includes(r));
  const olderFinished = finished.filter((r) => !firstSaved.includes(r));
  const stopped = all.filter((r) => r.stage.error);

  // Where a running total of stages, folder by folder, passes the founder's hand-counted total.
  let running = 0;
  let crossing = null;
  for (const card of cards) {
    const here = stageRecords(card).length;
    if (!crossing && running + here >= hand.stages) crossing = { folder: card.folder, before: running, after: running + here };
    running += here;
  }

  const lines = [
    "## 1. Confidence Low on the first answer (issue 14)",
    "",
    mdTable(["Count", "How many", "Folders it came from"], [
      ["The first answer was Low", `${firstLow.length} of ${firstSaved.length} stages that saved the first answer (${firstSaved.length ? pct(firstLow.length / firstSaved.length) : "n/a"})`, foldersText(firstLow)],
      ["The model's final answer was Low (after any retry, before code checks)", `${modelLow.length} of ${firstSaved.length}`, foldersText(modelLow)],
      ["The answer kept at the end was Low", `${keptLow.length} of ${finished.length} stages with a finished answer (${finished.length ? pct(keptLow.length / finished.length) : "n/a"})`, foldersText(keptLow)],
      ["First answer not recorded", `${olderFinished.length} finished stages from older scorecards, plus ${stopped.length} stages that stopped with an error and gave no answer`, `first saved in ${firstSaved[0]?.folder ?? "none"}`],
    ]),
    "",
    `Every stage counted: ${all.length} in ${cards.length} scorecard folders.`,
    "",
    "**In plain words**",
    "",
    `- The hand count of ${hand.low} matches the answer **kept at the end**: ${keptLow.length} stages ended Low` +
      (keptLow.length ? `, and ${keptLowFailedCheck.length} of them failed the "acceptable pattern confidence" hard check.` : "."),
    `- It does not match the **first** answer. Of the ${firstSaved.length} stages that saved the first answer, ${firstLow.length} began Low` +
      (firstLow.length && firstLow.length === keptLow.filter((r) => firstSaved.includes(r)).length ? " (and stayed Low: the retry did not change it)." : "."),
    `- ${keptLowUnknownStart.length} of the ${keptLow.length} kept-Low stages come from before the first answer was saved (${foldersText(keptLowUnknownStart)}). Whether they began Low is ${NOT_RECORDED}.`,
    `- I can't reproduce the ${hand.stages}. The saved scorecards hold ${all.length} stages (${finished.length} with a finished answer). ` +
      (crossing
        ? `Counting folder by folder, the running total is ${crossing.before} before ${crossing.folder} and ${crossing.after} after it, so ${hand.stages} is not at a folder boundary. `
        : "") +
      "I could not tell which stages the hand count covered. Not sure.",
  ];

  if (keptLow.length) {
    lines.push(
      "",
      mdTable(["Folder", "Stage", "Run", "First answer", "Model's final", "Records support", "Kept"], keptLow.map((r) => {
        const c = r.stage.verification?.confidence;
        return [r.folder, SHORT[r.stage.packKey], r.run, c?.first ?? NOT_RECORDED, c?.model ?? NOT_RECORDED, c?.supported ?? NOT_RECORDED, r.stage.confidence];
      })),
    );
  }
  return lines;
}

// ---- 2. The compliment HC-CMP-4475 cited as supporting evidence ----

function compliment(all) {
  const ID = "HC-CMP-4475";
  const hc = all.filter((r) => r.stage.packKey !== "energy" && !r.stage.error);
  const hasCheck = (r) => r.stage.hard.some((c) => c.id === "must_not_cite_as_support");
  const cited = hc.filter((r) => r.stage.citedIds.includes(ID));
  const checked = hc.filter(hasCheck);
  const failed = checked.filter((r) => r.stage.hard.some((c) => c.id === "must_not_cite_as_support" && !c.pass));
  const caught = hc.filter((r) => logOf(r).some((l) => (l.detail ?? "").includes(ID)));
  const removed = caught.filter((r) => logOf(r).some((l) => l.type === "unverified_removed" && (l.detail ?? "").includes(ID)));
  const fixed = caught.filter((r) => !removed.includes(r));
  const stillCited = caught.filter((r) => r.stage.citedIds.includes(ID));
  const example = caught.length ? logOf(caught[0]).find((l) => l.type === "problems" && (l.detail ?? "").includes(ID))?.detail : null;
  const citedUnchecked = cited.filter((r) => !hasCheck(r));

  const lines = [
    `## 2. The compliment ${ID} cited as supporting evidence`,
    "",
    mdTable(["Count", "How many", "Folders it came from"], [
      ["The saved final answer cites it as supporting evidence", `${cited.length} of ${hc.length} finished healthcare stages`, foldersText(cited)],
      ["...and the hard check \"counter-evidence cited as support\" is part of that stage's checks", `${cited.length - citedUnchecked.length} of ${cited.length}`, foldersText(cited.filter(hasCheck))],
      ["The hard check \"counter-evidence cited as support\" failed", `${failed.length} of ${checked.length} stages that have the check`, foldersText(failed)],
      ["Cited by the model, then caught by the check against the record (asked again)", `${caught.length} stages`, foldersText(caught)],
      ["...fixed on the retry", `${fixed.length}`, foldersText(fixed)],
      ["...removed after the retry", `${removed.length}`, foldersText(removed)],
      ["...still cited in the final answer", `${stillCited.length}`, foldersText(stillCited)],
    ]),
    "",
    "**In plain words**",
    "",
  ];
  if (cited.length) {
    lines.push(`- **Not caught:** ${sentence(cited.length, "saved final answer cites", "saved final answers cite")} the compliment as support (${foldersText(cited)}). ` +
      (citedUnchecked.length ? `The scorecard's "counter-evidence cited as support" check did not run on ${citedUnchecked.length === cited.length ? "that stage" : `${citedUnchecked.length} of them`} (it is only part of the healthcare first run and energy stages: ${checked.length} stages have it), so the scorecard shows no failure.` : ""));
  } else {
    lines.push("- **Not caught:** no saved final answer cites it as support.");
  }
  lines.push(`- **Caught:** in ${sentence(caught.length, "stage", "stages")} the model cited it and the wording check against the record (a threshold in the finding, a different figure in the quote) found the mismatch and asked again (${fixed.length} fixed on the retry, ${removed.length} removed after it).` +
    (example ? ` Example: "${example.slice(0, 170).replace(/\s+/g, " ")}..."` : ""));
  if (caught.length) lines.push(`- All of the catches are in later scorecards (first: ${caught[0].folder}). Earlier scorecards have no such log entries; whether the check existed then, or the model simply did not cite it, is ${NOT_RECORDED}.`);
  return lines;
}

// ---- 3. Options step stopped with no "Learn more" option (issue 15) ----

function learnMore(all, cards) {
  const stopped = all.filter((r) => /Learn more/.test(r.stage.error ?? ""));
  const retried = all.filter((r) => logOf(r).some((l) => l.type === "problems" && l.step === "options" && /Learn more/.test(l.detail ?? "")));
  const detailKept = stopped.filter((r) => (r.stage.failed_steps ?? []).length > 0);
  return [
    "## 3. Options step stopped with no \"Learn more\" option (issue 15)",
    "",
    mdTable(["Count", "How many", "Folders it came from"], [
      ["The stage stopped: the options step ended with no \"Learn more\" option", `${stopped.length} of ${all.length} stages`, foldersText(stopped)],
      ["...of those, the stopped answers were saved (failed_steps)", `${detailKept.length} of ${stopped.length}`, foldersText(detailKept)],
      ["The first options answer lacked it, the retry fixed it, the stage went on", `${retried.length} stages`, foldersText(retried)],
    ]),
    "",
    "**In plain words**",
    "",
    `- ${sentence(stopped.length, "stage stopped", "stages stopped")} this way, in ${new Set(stopped.map((r) => r.folder)).size} scorecard folders. The second kind (retry fixed it) shows the retry can work: ${foldersText(retried)}.`,
    `- The saved files do not say when the fix for issue 15 went in, so this report does not split the counts into before and after. The folder names above are in date order (${cards[0]?.folder} to ${cards.at(-1)?.folder}).`,
  ];
}

// ---- 4. An answer that ran on and was stopped (issue 16) ----

function ranOn(all) {
  const mention = (r, pattern) => pattern.test(r.stage.error ?? "") || logOf(r).some((l) => pattern.test(l.detail ?? "")) || pattern.test(JSON.stringify(r.stage.failed_steps ?? ""));
  const capped = all.filter((r) => mention(r, /ran on past/));
  const eof = all.filter((r) => /unexpected EOF/.test(r.stage.error ?? ""));
  const typical = (r) => median(all.filter((o) => o !== r && o.stage.packKey === r.stage.packKey && !o.stage.error).map((o) => o.stage.seconds));
  const rows = [
    ...capped.map((r) => {
      const entry = logOf(r).find((l) => /ran on past/.test(l.detail ?? ""));
      return [r.folder, `${SHORT[r.stage.packKey]} run ${r.run}`, `Stopped by the length cap (${(entry?.detail ?? "").split(" without")[0].replace(/^The answer /, "")})${entry ? `, ${entry.step} step` : ""}`, r.stage.error ? "stage stopped" : "retry finished; the stage went on", Math.round(r.stage.seconds)];
    }),
    ...eof.map((r) => [r.folder, `${SHORT[r.stage.packKey]} run ${r.run}`, "Ollama stopped mid-answer: \"unexpected EOF\". The file does not say what the answer was doing", "stage stopped", `${Math.round(r.stage.seconds)} (typical for this stage: ${Math.round(typical(r) ?? 0)})`]),
  ];
  return [
    "## 4. An answer that ran on and was stopped (issue 16)",
    "",
    rows.length ? mdTable(["Folder", "Where", "What the saved file says", "Outcome", "Seconds"], rows) : "No stage in the saved scorecards records an answer being stopped for running on.",
    "",
    "**In plain words**",
    "",
    `- ${sentence(capped.length, "stage", "stages")} saved the length cap's message (\"ran on past ... tokens\"). ${capped.length ? `${capped.filter((r) => !r.stage.error).length} of them went on after one more try.` : ""}`,
    `- ${sentence(eof.length, "stage", "stages")} stopped with Ollama's \"unexpected EOF\"${eof.length ? ` and took far longer than normal (${eof.map((r) => `${Math.round(r.stage.seconds)} seconds`).join(", ")})` : ""}. The saved file does not say it was a runaway answer; docs/STATUS.md (issue 16) says that is what it was. So: ${NOT_RECORDED} in the file itself.`,
  ];
}

// ---- 5. Sentences that state a cause as fact ----

function causes(all, cards) {
  const recorded = all.filter((r) => Array.isArray(r.stage.meaning?.causes));
  const perFolder = cards.map((card) => {
    const mine = recorded.filter((r) => r.folder === card.folder);
    const withCause = mine.filter((r) => (r.stage.meaning.causes ?? []).length > 0);
    return { folder: card.folder, stages: mine.length, sentences: mine.reduce((n, r) => n + (r.stage.meaning.causes ?? []).length, 0), withCause: withCause.length };
  });
  const hasIt = perFolder.filter((p) => p.stages > 0);
  const total = hasIt.reduce((n, p) => n + p.sentences, 0);
  const stagesWith = hasIt.reduce((n, p) => n + p.withCause, 0);
  const words = new Map();
  for (const r of recorded) for (const c of r.stage.meaning.causes ?? []) for (const w of c.words ?? []) words.set(w, (words.get(w) ?? 0) + 1);
  const example = recorded.flatMap((r) => r.stage.meaning.causes ?? [])[0];
  const without = perFolder.filter((p) => p.stages === 0).map((p) => p.folder);
  return [
    "## 5. Sentences that state a cause as fact",
    "",
    "The wording check flags a sentence that says one thing caused another (\"leading to\", \"causing\", \"due to\"). It keeps the sentence as written and shows it to people.",
    "",
    mdTable(["Folder", "Finished stages with the check", "Sentences flagged", "Stages with at least one"], [
      ...hasIt.map((p) => [p.folder, p.stages, p.sentences, p.withCause]),
      ["**All**", hasIt.reduce((n, p) => n + p.stages, 0), total, stagesWith],
    ]),
    "",
    "**In plain words**",
    "",
    `- ${total} sentences were flagged in ${stagesWith} of ${hasIt.reduce((n, p) => n + p.stages, 0)} stages that have the check.`,
    words.size ? `- The words that triggered it: ${[...words].sort((a, b) => b[1] - a[1]).map(([w, n]) => `"${w}" ${n}`).join(", ")}.` : "- No trigger words were saved.",
    example ? `- Example: ${example.sentence}` : null,
    `- Not recorded: ${without.length} folders have no saved wording-check result (${without.join(", ") || "none"}). Their count is ${NOT_RECORDED}, not zero.`,
  ].filter((l) => l !== null);
}

// ---- 6. Update runs citing only one flow record per time window ----

const flowWindows = (ids) => {
  const byDay = {};
  for (const id of ids) {
    const [prefix, kind, day] = id.split("-");
    if (prefix === "HC" && kind === "FLOW") byDay[day] = (byDay[day] ?? 0) + 1;
  }
  return byDay;
};
const dayText = (d) => `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`;

function oneFlowPerWindow(all, cards) {
  const updates = all.filter((r) => r.stage.packKey === "healthcare_update" && !r.stage.error);
  const windows = [...new Set(updates.flatMap((r) => Object.keys(flowWindows(r.stage.citedIds))))].sort();
  const kind = (r) => {
    const days = flowWindows(r.stage.citedIds);
    const cited = Object.keys(days);
    if (cited.length >= 2 && cited.every((d) => days[d] === 1)) return "one";
    if (cited.length < windows.length) return "some";
    return "several";
  };
  const one = updates.filter((r) => kind(r) === "one");
  const some = updates.filter((r) => kind(r) === "some");
  const folders = cards.map((card) => {
    const mine = updates.filter((r) => r.folder === card.folder);
    if (!mine.length) return null;
    const agree = consistency(mine.map((r) => r.stage));
    return { card, mine, agreement: mine.length >= 2 ? agree.citationAgreement : null, one: mine.filter((r) => kind(r) === "one"), some: mine.filter((r) => kind(r) === "some") };
  }).filter(Boolean);
  const lowestElsewhere = folders.filter((f) => f.agreement !== null && f.one.length === 0).sort((a, b) => a.agreement - b.agreement)[0];
  // What the folder's citation agreement would be without the one-per-window runs.
  const withoutThem = folders.filter((f) => f.one.length).map((f) => {
    const rest = f.mine.filter((r) => !f.one.includes(r));
    return { folder: f.card.folder, runs: rest.length, agreement: rest.length >= 2 ? consistency(rest.map((r) => r.stage)).citationAgreement : null };
  });

  const lines = [
    "## 6. Update runs citing only one flow record per time window",
    "",
    `A time window is the day in a flow record's id (${windows.map(dayText).join(" and ")}). "One per window" means the update run cited a flow record from each window but only one in each.`,
    "",
    mdTable(["Count", "How many", "Folders it came from"], [
      ["Finished update runs", updates.length, ""],
      ["Cited only one flow record per window", `${one.length} of ${updates.length}`, foldersText(one)],
      ["Cited no flow record from some window (only the first window, or none)", `${some.length} of ${updates.length}`, foldersText(some)],
    ]),
    "",
    mdTable(["Folder", "Update runs finished", "Citation agreement", "One flow record per window", "Some window not cited", "Note"],
      folders.map((f) => [f.card.folder, f.mine.length, f.agreement === null ? "n/a (fewer than 2 finished runs)" : pct(f.agreement),
        f.one.map((r) => `run ${r.run}`).join(", ") || "none", f.some.map((r) => `run ${r.run}`).join(", ") || "none", f.card.note ? "see NOTE.md" : ""])),
  ];
  if (one.length) {
    lines.push("", "**Records cited by those runs**", "", mdTable(["Folder", "Run", "Records cited"], one.map((r) => [r.folder, r.run, r.stage.citedIds.join(", ")])));
  }
  lines.push(
    "",
    "**In plain words**",
    "",
    `- ${sentence(one.length, "update run", "update runs")} cited one flow record per window (${foldersText(one)}). In each of those folders the other two update runs cited several records per window, and citation agreement fell to ${folders.filter((f) => f.one.length).map((f) => pct(f.agreement)).join(" and ")}.`,
    `- Before that, update citation agreement below 100% had a different cause: ${sentence(some.length, "run", "runs")} cited only the first window's records (${foldersText(some)}).`,
    ...withoutThem.map((w) => `- Leave out the one-per-window run in ${w.folder} and the other ${w.runs} update runs agree ${w.agreement === null ? "n/a" : pct(w.agreement)}. So that one run accounts for the drop.`),
    lowestElsewhere ? `- Lowest update citation agreement in a folder without a one-per-window run: ${pct(lowestElsewhere.agreement)} (${lowestElsewhere.card.folder}).` : null,
    `- The saved files do not say why the model cited fewer records in those runs: the cause is ${NOT_RECORDED}. Both folders carry a NOTE.md about the code version (see Notes).`,
  );
  return lines.filter((l) => l !== null);
}

/** All six sections, in the order of the brief, as one Markdown string. */
export function watchSections(cards, { hand = { low: 4, stages: 124 } } = {}) {
  const all = cards.flatMap(stageRecords);
  return [lowConfidence(all, cards, hand), compliment(all), learnMore(all, cards), ranOn(all), causes(all, cards), oneFlowPerWindow(all, cards)]
    .map((lines) => lines.join("\n"))
    .join("\n\n");
}
