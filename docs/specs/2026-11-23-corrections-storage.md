# Corrections: how they are stored (stage 5 design)

Status: **draft, waiting for the founder's OK.** No code is written for this yet.
Parent spec: `docs/specs/2026-11-12-signals-redesign.md`, section 5. Mockup: `MapEdit.dc.html`.

## What this has to guarantee

From the spec, and the rules that already hold for Threads:

1. A correction never changes a record, a pipeline run or Threadline's draft. It is added
   beside them.
2. Each correction is signed with a **role and a time**, never a name, plus what was changed and why.
   The reason is required.
3. Corrections stay with the Thread through updates (new records, re-run analysis).
4. Each correction can be undone, and "Show Threadline's original" turns all of them off.
5. They are **not** fed into prompts or training in this build, but they are stored cleanly
   enough to be used that way later.
6. Nothing moves a Thread's status. A correction is never a status change.

## Where they live

A new list on the Thread, `corrections`, saved in the same file as the rest of the Thread
(`signals/threads/THR-….json`). This follows how `context_notes`, `rejections` and
`information_requests` already work.

- Threads saved before this change have no `corrections` field. They are read as an empty list
  and nothing else is migrated or rewritten.
- No new files and no new folders. Exporting a Thread carries its corrections with it.

Why not a separate file: a correction only makes sense next to the Thread and the run it
corrects. Keeping them in one file means they can't drift apart, be lost on their own, or be
saved half-way.

## The shape of one correction

```json
{
  "id": "COR-2",
  "kind": "mark_relevance",
  "role": "Manager",
  "time": "2026-11-12T10:02:00.000Z",
  "reason": "Machine was repaired before 5 pm; no link to waits.",
  "trust_label": "Experiential",
  "run": 2,
  "record": { "source_id": "HC-CMP-4480", "relevance": "unrelated" },
  "undone": null
}
```

```json
{
  "id": "COR-1",
  "kind": "add_cause",
  "role": "Front-line lead",
  "time": "2026-11-12T09:14:00.000Z",
  "reason": "Sick call not backfilled; the records don't show staffing.",
  "trust_label": "Experiential",
  "run": 2,
  "cause": {
    "text": "One physician short",
    "time_range": { "start": "2026-09-20T15:00", "end": "2026-09-20T18:00" },
    "driver": "primary"
  },
  "undone": null
}
```

| Field | Meaning | Rules |
| --- | --- | --- |
| `id` | `COR-1`, `COR-2`… numbered within the Thread | Never reused, even after undo |
| `kind` | `add_cause` or `mark_relevance` | Only these two in this build |
| `role` | `Manager` or `Front-line lead` | From `ROLES` in `threads.js`; no names |
| `time` | When it was saved (ISO, UTC) | Set by code |
| `reason` | Why | Required, trimmed, at most 1000 characters (same as other notes) |
| `trust_label` | Always `Experiential` | Set by code, so it always shows amber as "Staff input" |
| `run` | Which pipeline run was on screen (1 = first) | Says what the person was looking at when they corrected it |
| `record` | For `mark_relevance`: the record ID and the mark | `relevance` is one of `supports`, `points_other_way`, `possibly_related`, `unrelated` |
| `cause` | For `add_cause`: the words, an optional time range, and where it goes on the drivers view | `text` required (at most 200 characters); `time_range` optional, written like record times (`2026-09-20T15:00`), start not after end; `driver` is `primary` (default) or `secondary` |
| `undone` | `null`, or `{ "role", "time" }` when someone pressed Undo | Undo keeps the correction, so the history stays complete |

Each save and each undo also adds a line to the Thread's `history`, for example
"Correction COR-2: marked HC-CMP-4480 unrelated", by the role and at the time. It keeps the
Thread's status as it is.

## How each rule is met

- **Records and the draft are never changed.** The new functions (`addCause`, `markRelevance`,
  `undoCorrection` in `threads.js`) may only append to `corrections` and `history` and set
  `updated_at`. Tests save a deep copy of `runs`, `windows`, `files` and the records first and
  check that all four are unchanged afterwards.
- **Signed.** "Signed" here means role and time, set by code, as for every other action on a
  Thread. It is not a cryptographic signature. (If you want corrections to be tamper-evident,
  each one could carry a hash of the one before it. I'd leave that until it's needed.)
- **They survive updates.** `updateThread` doesn't touch `corrections`. A mark is tied to a record ID,
  not to a place in a run, so it still applies after a re-run. If the new run no longer cites
  that record, the mark still shows. If the record itself has gone from the processed folder,
  the mark shows "record not found", the same as elsewhere.
- **Undo, and "Show Threadline's original".** Undo sets `undone`. "Show Threadline's original" is
  only a viewing choice, remembered per user in the app's settings like the tab and map view. It
  isn't saved on the Thread, so turning it on for yourself doesn't hide corrections from anyone
  else.
- **Not fed to the AI.** The pipeline is built from records and domain rules, not from the
  Thread file. A test checks that a pipeline run's input is the same with or without
  corrections on the Thread.
- **Clean for later use.** Every correction names the Thread, the run it was made against, the
  record (by ID) and the role. That is enough to compare the same correction across sites
  later without changing this shape.

## How the screens use them (for stage 5's build, not storage)

- **Which mark shows.** If a record has several marks that haven't been undone, the latest one
  shows. Earlier ones stay in the list as "Replaced by COR-n".
- **Records that don't fit.** As already decided, a person's mark replaces the neutral "Not
  counted as support" tag on these cards, shown as Staff input.
- **Timeline.** A Staff input lane appears when there is a cause with a time range inside an
  occasion's hours. A marked event card shows its mark and an "Edited" note, and the original
  stays visible, faded.
- **Drivers.** An added cause shows in its chosen column in amber, as Experiential.

## Questions for you

1. **Roles.** The mockup signs a correction "Charge nurse". The app has only two roles, Manager
   and Front-line lead. Should corrections use those two, as I've assumed, or do you want more
   specific roles? That would also change the role picker.
2. **Which Threads can be corrected.** I suggest open Threads only, and read-only once a Thread is
   Closed or Not confirmed. Or should corrections be allowed at any status?
3. **Who can undo.** I suggest either role can undo any correction, and the undo is recorded with
   the role that undid it. The alternative is that only the same role that made it can undo it.
4. **The mockup's wording under "How corrections are used".** Two lines promise more than this
   build does:
   - "the next update starts from them": in this build, corrections carry forward and stay
     shown, but the analysis doesn't use them.
   - "becomes a reviewed example to test and improve the engine": that is future work.

   I'd reword both to say what happens today, unless you want to keep them as a statement of
   intent.

## Tests to write first (once this is approved)

- Each kind saves with role, time, reason and `Experiential`, and adds a history line.
- Rejected: no role, a role outside `ROLES`, no reason, empty cause text, an unknown relevance,
  a time range with start after end, or a correction on a closed Thread (if question 2 goes
  that way).
- Runs, windows, files and records are unchanged after saving and after undo.
- Corrections survive `updateThread`, and their IDs keep counting after an undo.
- Undo sets `undone`, never removes the correction, and can't undo the same one twice.
- A Thread saved without `corrections` loads and corrects normally.
- "Latest active mark wins" for a record with several marks.
- The pipeline's input is identical with and without corrections.
