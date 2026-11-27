# Walkthrough of the Mac app

Instructions for a Claude Code session running **on the founder's Mac**, in the Threadline
folder. This is the walkthrough of the Mac app on the current `main`: the founder clicks through
Signals (and, if there's time, Trace), and the session writes down what happens.

The founder is a nurse leader, not a developer: explain results in plain language, keep steps
small, and say "not sure" where you aren't.

## Rules for this session

- **Don't change any code, prompts, schemas or tests.** This is a walkthrough. If something
  fails, report it (with the exact output); don't fix it.
- **Don't edit** `data/eval/answer-key.json`, the decoy records in `data/eval/decoys/`, or
  `docs/test-results/2026-09-28/`. They hold the founder's clinical judgement.
- Nothing needs committing or pushing.
- All data is synthetic. Nothing here needs the internet except `git` and `npm install`.
- The benchmark packs and **Check now** keep the model busy for a while (times below). Run them
  only when the founder is at the keyboard and has chosen the time.

## 1. Start from main, run the tests

```bash
git switch main && git pull
```

```bash
npm install
```

```bash
npm test
```

**Expected:** the last lines say `ℹ fail 0` (the pass number grows as tests are added, so it
isn't fixed here). Report the pass and fail numbers.
If anything fails, copy the failing test names and their error lines, and stop there.

Then check that Ollama is ready:

```bash
ollama list
```

**Expected:** `command-r` is listed. If Ollama isn't running, ask the founder to open the
Ollama app. If `command-r` is missing: `ollama pull command-r` (a large download; ask first).

## 2. Start the app

There are two ways. Pick one with the founder.

**If only the founder clicks** (the session can't see the window):

```bash
cd desktop && npm run dev
```

To stop it: close the window, or press Ctrl+C in the terminal.

**If the session should see and click the window (computer use):** build the app, then open it
by its full path:

```bash
cd desktop && npm run build
```

```bash
open ~/Projects/threadline/desktop/src-tauri/target/release/bundle/macos/Threadline.app
```

Why: `npm run dev` runs a bare developer program that computer use can't control, and opening
"Threadline" by name can start an older copy. The build may take several minutes (not sure how
long on this Mac).

## 3. The app (the founder clicks)

**What's on the screen.** A bar across the top, the same everywhere: a button that folds the list
of conversations, the logo, the **Trace | Signals** switch (at the left, next to the logo), and
light/dark (at the right). **Trace** is the conversation with documents (it used to be the
Standard, Focus and Review modes). **Signals** is the monitor. Signals has its own toolbar: the
views **Overview | Threads | Activity | Help**, **Acting as** (the role you're using) with
**Set up roles…**, and **Check now** and **Digest**.

Walk the founder through these, one at a time, and write down what they report:

1. Click **Signals** in the top bar, then the **Threads** view. At the bottom left, under the
   list of Threads, click **Run benchmark packs**. Wait for two Threads to appear (healthcare and
   energy). *About 10–15 minutes each with Command R.*
2. In the list, each row shows the domain and site, the pattern, then side by side: the status
   (for example "Flagged for review"), the confidence (for example "Medium") and the occasions
   (for example "1 occasion"), and when it was updated. A blue **Needs your review** tag appears on a
   Thread the chosen role can act on now. Does each new Thread show its confidence and
   "1 occasion"?
3. Open the healthcare Thread. It's one page, in this order: **1 What happened**, **2 Is it
   real?**, **3 Why it happens**, **4 What could be done**, **5 Decide**, then **Full detail**
   (folded). The outline bar at the top jumps between them. (There's no "manager brief" to scroll
   any more.) Check:
   - Under **2 Is it real?**, **"In the records' own words"**: the incident and complaint, each
     as an exact quote in quotation marks, with its record number and "quote verified".
   - Under **2 Is it real?**, **"What was checked"**: a line beginning **"Checked against their
     records: …"**, and anything under **"Removed or replaced as unverified"** (read it out). A
     short form of the same summary also appears under 1, **"What Threadline noticed"**.
   - Under **2 Is it real?**, **"Policy and practice"**: a line **"Policy wording
     (HC-POL-CTAS-ESC): “…”"**.
   - Open **Full detail → All findings**: each finding with its exact quote, or the flow row's
     values (for example "Bed occupancy: 0.96").
4. Back in the **Threads** view, click **Add test flow file** (bottom left, under the list), then
   **Check now** (in the Signals toolbar). The model reads the new file: *about 10–15 minutes*.
   The healthcare Thread should then show **"2 occasions"** in the list, and two dates at the top
   of its page (Sep 20 and Sep 22).
5. The decision path, on the healthcare Thread. The buttons sit in a **"Needs your review"** panel under
   the Thread's title (tinted blue when the chosen role can act now), and again under **5
   Decide**. When it's another role's turn, the panel is plain and says **"Not your turn yet"**.
   Use **Acting as** in the Signals toolbar to switch roles.
   1. Manager: **Send for front-line validation** → status *Under review*
   2. Front-line lead: **Confirm pattern** → *Validated pattern*
   3. Manager: **Accept recommendation** → status **Decision recorded**, with a **Start outcome
      review** button and "Outcome review due <date>"
   4. Manager: **Start outcome review** → *Outcome review due*
   5. Manager: **Record outcome**, type anything under "What happened, and did it help?",
      **Close Thread** → *Closed*
6. *(Optional, if there's time.)* **Trace and Signals together.** This needs the Mac app; the
   web build has no Trace. Keep a role chosen in **Acting as**: a finding is saved with your role,
   and the box stays greyed out without one.
   1. On the healthcare Thread, under **2 Is it real?**, find **"Looked into in Trace"** and click
      **Start a conversation in Trace**. Trace opens with the Thread's records attached, and a
      line saying **"From Signals: …"**.
   2. Ask one question. Click a citation in the answer: the passage should open beside the
      conversation, with **Back to Sources** to close it.
   3. Click **Add a finding to the Thread…**, write one sentence in your own words, and click
      **Add to the Thread**.
   4. Click **Open the Thread in Signals ›**. The finding should appear under **"Context from
      staff"** (in 1 What happened) with **"From Trace: …"**. The Thread should show a
      **Traced** tag in the list. **Activity** should show the conversation ("Conversation
      started in Trace") and the finding (with a "From Trace" tag).
7. Anything that looks wrong, confusing or broken: what, where, and a screenshot if possible.

To stop the app: close the window (or, with `npm run dev`, press Ctrl+C in the terminal).

## 4. Report back

Write one summary, in plain language, that the founder can keep:

- `npm test`: pass and fail numbers
- Ollama: was `command-r` there?
- how the app was started (`npm run dev`, or the built app by its path)
- the app: what happened at each of steps 3.1 to 3.5, and 3.6 if it was done
- anything wrong, confusing or broken (step 3.7)
- anything surprising, and anything you weren't sure how to read
