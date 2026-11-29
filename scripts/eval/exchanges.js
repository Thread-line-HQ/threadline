// exchanges.js — saves the whole exchange with the model, for the run files (scripts/evaluate.js).
//
// A run file keeps each step's final answer (after the code's adjustments) and a log. This adds
// what the model was actually sent and what it said back, untouched: for every call to the
// model, in order, the step, the attempt (1 or 2), the messages sent, the raw answer, and the
// settings used. scripts/eval/replay.js feeds the raw answers back to check the code side again.
//
// The wrapper only watches. It hands the same messages and settings to the real ask and returns
// its answer, or throws its error, unchanged: what the model is sent and how answers are
// checked are not touched.
import { ReplyTooLongError } from "../../src/model.js";

// The first line of each step's system prompt (src/prompts/*.js) names the step.
const STEP_MARKERS = [
  ["SYSTEM PROMPT: PATTERN AND VIGNETTE", "pattern"],
  ["SYSTEM PROMPT: SYSTEM ANALYSIS", "analysis"],
  ["SYSTEM PROMPT: OPTIONS AND RECOMMENDATION", "options"],
  ["SYSTEM PROMPT: REVIEW CARD", "reviewCard"],
];

/** "pattern", "analysis", "options" or "reviewCard"; null when the prompt is not one of those. */
export function stepOfMessages(messages) {
  const system = messages?.[0]?.content ?? "";
  return STEP_MARKERS.find(([marker]) => system.includes(marker))?.[1] ?? null;
}

/** What went wrong, in a form that can be saved and turned back into the same kind of error. */
function describeError(err) {
  if (err instanceof ReplyTooLongError) return { kind: "ReplyTooLongError", message: err.message, limit: err.limit, tail: err.tail };
  return { kind: "Error", message: err?.message ?? String(err) };
}

/**
 * One recorder per run. `recorder.exchanges` fills up as the wrapped asks are used; save it as the
 * run file's top-level `exchanges` list. Each entry:
 *   { stage, step, attempt, messages, answer, settings }  (plus `error` when the call failed)
 * `answer` is the model's raw reply, or null when the call failed (then `error` says how).
 */
export function exchangeRecorder() {
  const exchanges = [];
  return {
    exchanges,
    /** `ask` wrapped to record every call under the given stage name ("healthcare", "healthcare_update"…). */
    wrap(ask, stage) {
      // runStep keeps one messages list for a step and adds to it for the retry, so the same list
      // arriving again is that step's next attempt.
      const sent = new WeakMap();
      return async (messages, settings) => {
        const attempt = (sent.get(messages) ?? 0) + 1;
        sent.set(messages, attempt);
        const entry = {
          stage,
          step: stepOfMessages(messages),
          attempt,
          messages: structuredClone(messages),
          answer: null,
          settings: structuredClone({ model: settings?.model, temperature: settings?.temperature, format: settings?.format }),
        };
        exchanges.push(entry);
        try {
          entry.answer = await ask(messages, settings);
          return entry.answer;
        } catch (err) {
          entry.error = describeError(err);
          throw err;
        }
      };
    },
  };
}
