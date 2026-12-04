// steps.js — the pipeline as a list: the steps, in the order they run. The loop that runs them
// is in run.js; each step is described in its own file.
//
//   pattern.js     Prompt 1: the pattern and the vignette          (asks the model; with
//                  config.patternChecker on, also the pattern check, patternCheck.js)
//   analysis.js    Prompt 2: the system analysis                   (asks the model)
//   evidence.js    evidence selection                              (code only)
//   options.js     Prompt 3: options and a recommendation          (asks the model)
//   reviewCard.js  Prompt 4: the front-line review card            (asks the model; or built in code
//                                                                   when config.codeReviewCard is on)
//   finish.js      the wording flags, then the numbers by reference (code only, quiet)
//
// Each entry is a function: given one run's context (context.js), it returns that step's
// description, so the step's checks can use that run's own tallies and the answers of the steps
// before it. It is called just before its step runs.

import { patternStep } from "./pattern.js";
import { analysisStep } from "./analysis.js";
import { evidenceStep } from "./evidence.js";
import { optionsStep } from "./options.js";
import { reviewCardStep } from "./reviewCard.js";
import { wordingFlagsStep, referencesStep } from "./finish.js";

export const STEPS = [patternStep, analysisStep, evidenceStep, optionsStep, reviewCardStep, wordingFlagsStep, referencesStep];
