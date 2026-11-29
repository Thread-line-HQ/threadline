# Architecture tidy-up: the three biggest files split up, with nothing changed

**Status (2026-11-29):** done on branch `i-am-m-e-architecture-tidy`, pull request 18, not merged.
Copilot did the work (brief 4, `docs/briefs/2026-11-29/4-architecture-tidy.md`) and ran out of
credits before writing this summary. Claude Code checked the branch and wrote this file.

## In short

| | Before | After |
| --- | --- | --- |
| `src/pipeline.js` (the four Signals steps) | 780 lines, one long function | 33 lines that keep the names other files import; the steps are in `src/pipeline/`, one file per step, run by one loop |
| `src/signals-ui.js` (the Signals screen) | about 3,000 lines | 29 lines that load 21 files, one per part of the screen |
| `src/app.js` (the chat screen) | about 2,200 lines | 30 lines that load 27 files in `src/chat/` |

What Threadline does is the same: the same prompts, the same checks, the same screens. How that
was checked is below.

## How it was checked

| Check | Result |
| --- | --- |
| Saved tests (`npm test`) | 624 of 624 pass. No existing test was changed; 5 new test files |
| Web build and Mac build | Both build |
| Same-behaviour check (`scripts/same-behaviour.js`): runs the four steps on 18 cases (both packs, the update, retries, removals, stops, numbers by reference) with fixed stand-in answers, and records every prompt sent, every result and the log | Run with the same script on `main` and on the branch: the two outputs are **identical, byte for byte**. Also no difference from the saved starting snapshot (`scripts/same-behaviour/baseline.json`) |
| The moves themselves | Every top-level function and value of the old `signals-ui.js` and `app.js` was found, word for word, in the new files. The only differences: values the files now share are read from one shared object (`sigState.…`, `chatState.…`), because a file can't change another file's variable. No screen value was left as two separate copies |
| The web build in a browser (main against the branch, same clean start) | The text of 12 screens is identical: Overview, Activity, Help, both Threads with every tab, the Drivers map, "What was checked", the digest, two tour steps, Roles setup. No errors |
| The Mac app's page in a browser (main against the branch), with a stand-in for the Mac's file system loaded with the app's saved, synthetic data | The text of 22 screen states is identical: all 7 saved conversations, a citation opened in each, Sources and sidebar hidden, new conversation, Select, Signals and a Thread from inside the app, back to Trace. The files it would save are the same. No errors |
| The Mac app itself | Built from the branch and opened. **Not clicked through yet** (the screen was locked). See "Still to do" |

## The new layout

### `src/pipeline/` (engine, protected)

`steps.js` lists the steps in order; `run.js` is the one loop that runs them; `context.js` holds
what one run shares (inputs, the log, the tallies).

| File | Lines | What it is |
| --- | --- | --- |
| `pipeline/analysis.js` | 161 | Step 2 of 4: the system analysis (Prompt 2). |
| `pipeline/context.js` | 71 | Everything one pipeline run shares: what goes in, the log, the tallies, and the checking set-up that more than one step uses. |
| `pipeline/evidence.js` | 19 | Evidence selection: code only, no prompt and no retry. |
| `pipeline/finish.js` | 70 | The two closing parts of a run. |
| `pipeline/helpers.js` | 100 | Small helpers the pipeline steps share. |
| `pipeline/options.js` | 78 | Step 3 of 4: options and a recommendation (Prompt 3). |
| `pipeline/pattern.js` | 276 | Step 1 of 4: the pattern and the vignette (Prompt 1). |
| `pipeline/reviewCard.js` | 122 | Step 4 of 4: the front-line review card (Prompt 4). |
| `pipeline/run.js` | 77 | Runs the list of steps (steps.js) with one loop, then builds the result. |
| `pipeline/steps.js` | 23 | The pipeline as a list: the steps, in the order they run. |
| `pipeline/textChecks.js` | 63 | The checks on the model's free text (a field, or one item of a list) that more than one step uses: the figures in it must be in the records the step was given, and a time of day may not be used as a length of time. |

### The Signals screen (screen files, allowed list)

| File | Lines | What it is |
| --- | --- | --- |
| `signals-checking.js` | 141 | Showing the checking: the short steps played the first time a Thread's latest run is opened. |
| `signals-corrections.js` | 214 | The map's Edit mode: adding causes, marking a box, and the list of corrections. |
| `signals-helpers.js` | 110 | Small helpers the Signals screen files share: building elements, plurals, times, and the saved settings. |
| `signals-nav.js` | 170 | Moving around the Signals screen: the view switch, the side navigation and quick search (⌘K). |
| `signals-page.js` | 163 | Drawing the Signals page: the toolbar, the Thread list on the left, the digest panel and the badge. |
| `signals-setup.js` | 194 | Start-up of the Signals screen: the roles, the toolbar buttons, and "Check now". |
| `signals-state.js` | 33 | What the Signals screen remembers while it is open, in one place. |
| `signals-step-decide.js` | 231 | Thread page, step 5 "Decide": the actions panel, the stepper, and the forms the buttons open. |
| `signals-step-detail.js` | 97 | Thread page, "Full detail": all findings, the system analysis and the history, folded. |
| `signals-step-happened.js` | 122 | Thread page, step 1 "What happened": what was noticed, the trend, the key numbers, the review card, context notes. |
| `signals-step-options.js` | 81 | Thread page, step 4 "What could be done": the options, drafted for a person to judge. |
| `signals-step-real.js` | 227 | Thread page, step 2 "Is it real?": the chart and quotes, what code checked, the policy, what doesn't fit. |
| `signals-step-why.js` | 311 | Thread page, step 3 "Why it happens": the map (timeline and drivers) and the records beside it. |
| `signals-thread.js` | 258 | The Thread page frame: the header, the outline, the six steps in order, opening a Thread, and the origin labels and section frame every part uses. |
| `signals-tips.js` | 80 | The small "i" help tips: the dot, the box and where it sits. |
| `signals-tour.js` | 222 | The tour of the Signals screen: its steps, the outline around each part and where the box sits. |
| `signals-trace.js` | 107 | Links with Trace (the conversations): what the Thread page and Trace tell each other. |
| `signals-ui.js` | 29 | The Signals mode screen (system signals / operational patterns). |
| `signals-view-activity.js` | 86 | The Activity view: what people and Threadline did, newest first. |
| `signals-view-help.js` | 92 | The Help view: the Signals guide, shown as written (docs/guide-signals.md). |
| `signals-view-overview.js` | 283 | The Overview view: the tiles, the Thread list with its filters and the occasion timeline. |

### `src/chat/` (the chat screen; engine side, protected, not in the web build)

| File | Lines | What it is |
| --- | --- | --- |
| `chat/ask.js` | 214 | Sending a question: what the AI is sent (the conversation and the best-matching passages) and the answer coming back. |
| `chat/citations.js` | 47 | Citations across the thread: their numbers, which passages are cited, and each document's colour. |
| `chat/composer.js` | 142 | The message box: attaching files, the files waiting to be sent, and sending. |
| `chat/drag-link.js` | 207 | Dragging a dot to link things: the drag itself, the saved link lines and reviewing a connection. |
| `chat/elements.js` | 20 | The page elements the chat screen works with, looked up once: $(id), and el.<name> for the ones used most. |
| `chat/export-thread.js` | 37 | Export: saving a conversation as a Markdown file. |
| `chat/format.js` | 27 | Small helpers the chat files share: a span, plurals, times and short names. |
| `chat/gaps.js` | 130 | Find gaps, trust labels and the domain picker. |
| `chat/header.js` | 56 | The header and the Trace / Signals switch. |
| `chat/hover-lines.js` | 107 | Lines and hovering: the lines that join a citation to its source, drawn again whenever something scrolls or resizes. |
| `chat/layout.js` | 39 | The page layout: which pane shows on the right, and folding the sidebar. |
| `chat/model-picker.js` | 20 | The model picker beside the message box. |
| `chat/rename-delete.js` | 74 | Renaming a conversation and deleting one. |
| `chat/render.js` | 25 | Drawing everything: one call that redraws every part of the chat screen. |
| `chat/reply-format.js` | 51 | Formatted replies: the AI's Markdown turned into safe HTML, with citation buttons. |
| `chat/review.js` | 97 | The document pane: the cited document beside the conversation, with its passages. |
| `chat/rules.js` | 107 | The House rules window: a domain's terms and rules, and making a rule from a gap check. |
| `chat/select.js` | 136 | Selecting several conversations or sources at once, and removing sources. |
| `chat/settings.js` | 24 | Remembered view preferences (the place, whether Sources is open, the folded list), kept in the browser's local storage. |
| `chat/sidebar.js` | 132 | The sidebar: past conversations (search, groups by date), the rail, and the drawer on narrow windows. |
| `chat/signals-link.js` | 147 | Trace and Signals, linked: what Signals is told about conversations, and opening a conversation from a Thread or the other way round. |
| `chat/sources.js` | 161 | The Sources panel (the right side, unless a document is open): the cards, their trust labels and opening or closing it. |
| `chat/start.js` | 104 | Starting up and opening a conversation: filling in the icons, loading the saved conversations and their documents. |
| `chat/state.js` | 32 | What the chat screen remembers while it is open, in one place. |
| `chat/thread.js` | 292 | The thread (middle column): the messages, the reply as it streams in, errors, citation buttons and margin notes. |
| `chat/toast.js` | 13 | The short message at the bottom of the window. |
| `chat/viewer.js` | 52 | The document pop-up: opening a file's text in a window. |

## The move list

Which function or value from the old file now lives where. Use it if this branch has to be redone
on top of another change to the same screens (for example the Thread lifecycle work).

### From `src/signals-ui.js`

| New file | Moved there |
| --- | --- |
| `(shared state object)` | `threads`, `selectedId`, `role`, `busy`, `form`, `showingDigest`, `alertState`, `mapSelected`, `editMode`, `causeFormOpen`, `showOriginal`, `records`, `view`, `rules`, `toast`, `discussInThread`, `traces`, `openTraceIn`, `checking`, `tourAt` |
| `signals-checking.js` | `CHECK_STEP_MS`, `checksShown`, `checkKey`, `reducedMotion`, `markChecksShown`, `checkingFor`, `stopChecking`, `advanceChecking`, `finishChecking`, `paintCheckStep`, `announce`, `checksLink`, `checkLine`, `checkingLine` |
| `signals-corrections.js` | `CORRECTIONS_USED`, `canCorrect`, `mapTools`, `causeForm`, `markPanel`, `correctionWhat`, `correctionsSection` |
| `signals-helpers.js` | `$`, `WHEN_TAGS`, `whenTags`, `text`, `button`, `list`, `trustChip`, `sourceIds`, `labelled`, `placeholderTag`, `plural`, `timeOfDay`, `shortWhen`, `readSetting`, `readJsonList`, `readJsonSetting`, `saveSetting` |
| `signals-nav.js` | `WORDS_UI`, `SIGNALS_VIEWS`, `renderViewSwitch`, `signalsSearchItems`, `citedRecords`, `searchHint`, `openThreadFor`, `searchFocus`, `openFromSearch`, `keepSearchFocus`, `SIDE_ICONS`, `actionableThreads`, `renderSideNav` |
| `signals-page.js` | `renderSignals`, `shownKey`, `settleIn`, `renderList`, `renderTuning`, `yourMove`, `renderDigest`, `updateBadge` |
| `signals-setup.js` | `schemas`, `evidenceLibrary`, `roleSetup`, `roleProblems`, `kindHere`, `loadRoles`, `useRoles`, `initSignals`, `loadRecords`, `checkNow`, `showProgress` |
| `signals-step-decide.js` | `actionsPanel`, `STEPS`, `nextStep`, `renderStepper`, `renderOpenForm`, `chooseOptionForm`, `outcomeForm`, `openForm`, `act`, `inlineForm` |
| `signals-step-detail.js` | `detailSection`, `validationStatus` |
| `signals-step-happened.js` | `tileButton`, `goToPart`, `trendSection`, `noticedSection`, `tilesSection`, `renderCard`, `contextNotes` |
| `signals-step-options.js` | `openOptions`, `optionsSection`, `optionDetails` |
| `signals-step-real.js` | `BAR_HEIGHT`, `chartAndQuotes`, `showHour`, `checksSection`, `policySection`, `dontFitSection` |
| `signals-step-why.js` | `mapView`, `toggledOccasions`, `MAP_VIEWS`, `renderMapSection`, `mapItem`, `barMark`, `stack`, `drawTimeline`, `drawDrivers`, `mapLegend`, `fillMapPanel`, `rerenderKeepingFocus` |
| `signals-thread.js` | `renderDetail`, `THREAD_STEPS`, `stepGroup`, `renderOutline`, `showStep`, `markOutline`, `openingStep`, `showSignalThread`, `openThread`, `renderHeader`, `ORIGINS`, `originLabel`, `from`, `originKey`, `section` |
| `signals-tips.js` | `tipFor`, `tipPinned`, `helpDot`, `tipBox`, `showTip`, `placeTip`, `hideTip`, `withHelp` |
| `signals-tour.js` | `TOUR`, `tourTarget`, `tourFrom`, `tourButton`, `showView`, `showThread`, `startTour`, `endTour`, `showTourStep`, `placeTour` |
| `signals-trace.js` | `setTraces`, `baseName`, `tracesOf`, `relatedThreads`, `signalsRole`, `addTraceFinding`, `traceTitle`, `tracedTag`, `traceSection`, `discussSignal` |
| `signals-view-activity.js` | `activityWho`, `ACTIVITY_WHO`, `renderActivity` |
| `signals-view-help.js` | `inlineText`, `renderGuide`, `renderHelp` |
| `signals-view-overview.js` | `ovFilter`, `openThreadFromOverview`, `renderOverview`, `statusSlug`, `occasionTimeline`, `overviewFilters`, `setOvFilter`, `dayTag` |

### From `src/app.js`

| New file | Moved there |
| --- | --- |
| `(shared state object)` | `conversation`, `pending`, `isWaiting`, `live`, `hover`, `renamingId`, `sourcesOpen`, `place`, `docOpen`, `findingOpen`, `review`, `domainRules`, `selectingThreads`, `selectingSources` |
| `chat/ask.js` | `PASSAGE_BUDGET_CHARS`, `send`, `reviewNewDocuments`, `relatedThreads`, `askModel`, `buildModelMessages`, `citationsUsed` |
| `chat/citations.js` | `citationIndex`, `citedKeys`, `docIdOf`, `passageOf`, `docById`, `docStyle`, `srcColor`, `existingCitations` |
| `chat/composer.js` | `addFiles`, `renderComposer`, `pendingStatus` |
| `chat/drag-link.js` | `drag`, `dropTargetAt`, `snapPoint`, `finishDrag`, `reviewConnection`, `describeEnd`, `linkLines`, `linkEnd`, `keepInView`, `dragLine` |
| `chat/elements.js` | `$`, `el` |
| `chat/export-thread.js` | `exportThread` |
| `chat/format.js` | `textSpan`, `plural`, `clock`, `shortName`, `shortWhen` |
| `chat/gaps.js` | `showGapChecks`, `renderDomainOptions` |
| `chat/header.js` | `renderHeader`, `setPlace` |
| `chat/hover-lines.js` | `setHover`, `hoverTimer`, `hoverSource`, `scrollToCitations`, `refreshLines`, `lineTargetFor`, `centerOf`, `marginOf`, `isInside`, `isVisible`, `lineFrame`, `scheduleLines` |
| `chat/layout.js` | `sidebarFolded`, `pane`, `applyLayout`, `toggleSidebar` |
| `chat/model-picker.js` | `modelLabel` |
| `chat/rename-delete.js` | `startRenaming`, `renameBox`, `confirmDelete` |
| `chat/render.js` | `render` |
| `chat/reply-format.js` | `showFormatted`, `tidyCodeFences` |
| `chat/review.js` | `renderReview`, `showInReview`, `updatePageIndicator` |
| `chat/rules.js` | `rulesDomain`, `rulesFromClaim`, `openRulesDialog`, `renderRulesDialog`, `rulesRow`, `saveRules` |
| `chat/select.js` | `toggleIn`, `checkMark`, `removeSources` |
| `chat/settings.js` | `oldMode`, `readSetting`, `saveSetting` |
| `chat/sidebar.js` | `searchText`, `renderSidebar`, `historyItem`, `actionButton`, `groupByDate`, `newThread`, `openDrawer`, `closeDrawer` |
| `chat/signals-link.js` | `pushTraces`, `openTraceFromSignals`, `renderFromSignal`, `discussSignal` |
| `chat/sources.js` | `trustPicker`, `renderSources`, `documentMeta`, `shortCount`, `toggleSources`, `makeTrustPicker` |
| `chat/start.js` | `start`, `makeNewThread`, `isUntitled`, `showConversation`, `loadDocuments`, `saveQuietly` |
| `chat/state.js` | `pinned`, `docs`, `selectedThreads`, `selectedSources` |
| `chat/thread.js` | `threadItems`, `renderThread`, `messageRow`, `messageBlock`, `node`, `label`, `liveRow`, `updateLiveReply`, `upToLastCompletePiece`, `showError`, `wireCitations`, `addNotes` |
| `chat/toast.js` | `toastTimer`, `showToast` |
| `chat/viewer.js` | `openViewer`, `appendWithHighlight` |

### From `src/pipeline.js`

`runPipeline` was rewritten as one loop over the step files, so it can't be matched word for word;
the same-behaviour check above is what shows it does the same. The helpers moved as they were:

| New file | Moved there |
| --- | --- |
| `pipeline/helpers.js` | `forModel`, `forEvidencePrompt`, `unique`, `learnMoreProblem`, `tidyGraph`, `selectEvidence`, `individualMonitoringProblems`, `enforceEvidenceRules`, `cardWordCount` |
| `pipeline/pattern.js` | `SUPPORTS`, `NOT_FIT_CONFIDENCE` |
| `pipeline/run.js` | `runPipeline` |

## Other changes on this branch

- `vite.config.js`: `src/pipeline/` and `src/chat/` added to the engine list, so the web build
  refuses them. Tested in `tests/engineGuard.test.js`.
- `AGENTS.md`: the new files added to the Protected list (`src/pipeline/`, `src/chat/`) and the
  Allowed list (the new Signals screen files).
- `scripts/same-behaviour.js` and `scripts/same-behaviour/`: the check above. Not part of
  `npm test`. Whoever changes a prompt or a check on purpose should save a new baseline.

## For the founder

1. **Found on the way, not fixed (outside this branch's approval):** the web build's guard has
   never refused files inside `src/prompts/` and `src/schemas/`. The list names them as folders,
   but the way the paths are built drops the final "/", so only a file named exactly
   `src/prompts` would be refused. Today nothing in the web build imports them, and the files that
   do (`src/pipeline.js`, `src/monitor.js`) are refused or swapped, so nothing has leaked. Copilot
   fixed it for the two new folders only. The fix for the old two is one line in
   `vite.config.js` (protected; needs your approval).
2. **Merge order:** the Thread lifecycle work also touches the Signals screen. If this branch is
   merged first, that work is built on the new layout and nothing has to be redone.
3. **Not sure:** behaviour that only shows when the model answers live (a reply streaming in
   chat, "Check now" running the steps) can't be compared on saved data. The code for both moved
   word for word, apart from the shared values.

## Still to do

- Click through the Mac app built from this branch: send a chat question (needs the local model),
  open a document, drag a link between two citations, rename and delete a test conversation,
  "Check now" with a test file.
