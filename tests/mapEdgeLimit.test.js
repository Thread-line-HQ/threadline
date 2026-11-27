// Issue 16 (founder, 2026-11-27): an analysis answer ran on repeating the map's connections
// (edges), which had no limit. The analysis format now allows at most 24 edges. No model needed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { validateAgainstSchema } from "../src/llm.js";
import { fixtureSteps, loadSchemas, clone } from "./helpers.js";

const schema = loadSchemas().analysis;

test("the analysis format allows at most 24 map edges", () => {
  assert.equal(schema.properties.graph.properties.edges.maxItems, 24);
});

test("a saved analysis (10 edges) still fits the format", () => {
  const analysis = fixtureSteps("rooming", 1).analysis;
  assert.deepEqual(validateAgainstSchema(analysis, schema), []);
});

test("24 edges fit; 25 are refused with the usual format message", () => {
  const analysis = clone(fixtureSteps("rooming", 1).analysis);
  const valid = analysis.graph.edges[0];
  analysis.graph.edges = Array.from({ length: 24 }, () => ({ ...valid }));
  assert.deepEqual(validateAgainstSchema(analysis, schema), []);
  analysis.graph.edges.push({ ...valid });
  assert.deepEqual(validateAgainstSchema(analysis, schema), ["answer.graph.edges: allows at most 24 items"]);
});

test("the web build labels that message as a format problem", async () => {
  const { labelFor } = await import("../web/retry-labels.js");
  assert.equal(labelFor("answer.graph.edges: allows at most 24 items"), "Answer didn't fit the required format");
});
