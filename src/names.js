// names.js — finding people's names in text. Threadline works with roles only, never names:
// this check runs on the model's output (llm.js) and on role names set up per customer (roles.js).
//
// Names, three patterns:
//  • an honorific and a name: "Dr. Patel", "Ms Chen", "Professor Singh"
//  • a credential, an initial and a surname: "RN J. Miller", "MD A. Okafor"
//  • an initial and a surname on their own: "J. Miller"
// Role words followed by a capitalised word ("Inspector Capacity", "Charge Nurse",
// "Operator Workload") are NOT treated as names: they're normal in option titles.
// ("Miss" right after "near" is the safety term "near miss", not a title: "Near Miss Report".)
const HONORIFIC_NAME = /\b(?<![Nn]ear[\s-]+)(?:Dr|Mr|Mrs|Ms|Miss|Mx|Prof|Professor|Doctor)\.?\s+(?:[A-Z]\.\s*)?[A-Z][a-z]{1,}/g;
const CREDENTIAL_NAME = /\b(?:RN|RPN|LPN|NP|PA|MD)\s+[A-Z]\.\s?[A-Z][a-z]+/g;
// (not after another initial, so abbreviations like "U.S. Standards" are fine)
const INITIAL_SURNAME = /(?<![A-Za-z]\.)\b[A-Z]\.\s?[A-Z][a-z]{2,}\b/g;

/** @returns {string[]} Each different thing in the text that looks like a person's name. */
export function peoplesNamesIn(text) {
  const s = String(text ?? "");
  return [...new Set([...s.matchAll(HONORIFIC_NAME), ...s.matchAll(CREDENTIAL_NAME), ...s.matchAll(INITIAL_SURNAME)].map((m) => m[0]))];
}
