// Chat: the Usage panel's topics and most-cited sources (src/chat/topics.js, usageFrom).
// Threadline works with roles, never names: a person's name typed into a question must never
// become a topic, whatever its case or place in the sentence (founder's request on #26).
// All data here is made up.
import test from "node:test";
import assert from "node:assert/strict";

// topics.js imports src/storage.js, which reads the Tauri file API when it loads. usageFrom is
// plain code, so a stand-in with just the names storage.js reads at load time is enough.
globalThis.window ??= {};
window.__TAURI__ ??= { fs: { BaseDirectory: { AppData: "AppData", Resource: "Resource" } } };
const { usageFrom } = await import("../src/chat/topics.js");

// A falls policy: its passages say "falls" and "checks", never a patient's name.
const PASSAGES = {
  "pol#0": "Falls prevention policy. After a fall, staff complete post-fall checks every hour.",
  "pol#1": "Falls risk is reviewed on admission and after any change in the patient's condition.",
  "rec#0": "Shift handover record: bed occupancy and wait times for the night shift.",
};
const passageTextOf = (docId, index) => PASSAGES[`${docId}#${index}`] ?? "";

const doc = (id, name) => ({ id, name });
const question = (text, extra = {}) => ({ role: "user", text, ...extra });
const answer = (...keys) => ({
  role: "assistant", text: "…",
  citations: Object.fromEntries(keys.map((k, i) => {
    const [docId, index] = k.split("#");
    return [String(i + 1), { docId, index: Number(index) }];
  })),
});
const topicWords = (result) => result.topTopics.map((t) => t.word);

test("a patient's name never becomes a topic, in any case or place, nor do courtesy titles", () => {
  const conversations = [{
    messages: [
      question("what does the policy say about mrs smith falls", { attachments: [doc("pol", "Falls policy.pdf")] }),
      answer("pol#0"),
      question("Smith fell again, what are the falls checks"),
      answer("pol#0"),
      question("can you check patient 4471 for John"),
      answer("pol#1"),
      question("Ask Dr. Patel about falls"),
      answer("pol#0"),
    ],
  }];
  const words = topicWords(usageFrom(conversations, { topN: 50, passageTextOf }));
  for (const name of ["smith", "john", "patel", "mrs", "dr"]) assert.ok(!words.includes(name), `"${name}" is a topic`);
  assert.ok(words.includes("fall"), "falls is a topic");
  assert.ok(words.includes("check"), "checks is a topic");
  assert.ok(!words.includes("4471"), "a bare number is not a topic");
});

test("words the cited passages don't use are not topics, and without passage text there are none", () => {
  const conversations = [{
    messages: [
      question("night shift wait times and parking", { attachments: [doc("rec", "Handover.txt")] }),
      answer("rec#0"),
    ],
  }];
  assert.deepEqual(topicWords(usageFrom(conversations, { passageTextOf })).sort(), ["night", "shift", "time", "wait"]);
  assert.deepEqual(usageFrom(conversations).topTopics, []);
});

test("a topic counts once per question, and link and intake messages are not questions", () => {
  const conversations = [{
    messages: [
      question("falls falls falls: what are the falls checks?", { attachments: [doc("pol", "Falls policy.pdf")] }),
      answer("pol#0"),
      question("falls checks", { kind: "link" }),
      answer("pol#0"),
      question("falls checks", { kind: "intake" }),
      answer("pol#0"),
      question("falls after a change in condition"),
      answer("pol#1"),
    ],
  }];
  const fall = usageFrom(conversations, { passageTextOf }).topTopics.find((t) => t.word === "fall");
  assert.equal(fall.count, 2);
  assert.equal(fall.topSourceName, "Falls policy.pdf");
});

test("most-cited sources add up each document's passages, and names are kept as plain data", () => {
  const html = "<img src=x onerror=alert(1)>.docx";
  const conversations = [{
    messages: [
      question("falls checks", { attachments: [doc("pol", "Falls policy.pdf"), doc("rec", html)] }),
      answer("pol#0", "pol#1", "rec#0"),
      question("falls checks again"),
      answer("pol#0"),
      question("what about a removed file"),
      answer("gone#0"),
    ],
  }];
  assert.deepEqual(usageFrom(conversations, { passageTextOf }).topSources, [
    { name: "Falls policy.pdf", count: 3 },
    { name: html, count: 1 },
    { name: "a removed document", count: 1 },
  ]);
});
