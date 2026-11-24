# Corrections: how they are stored (stage 5 design)

Status: **approved by the founder, 2026-11-23** (including the reopening rule). Built in stage 5.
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

## Founder's answers (2026-11-23)

1. **Roles: the two existing roles, Manager and Front-line lead,** with room to add roles
   later. See "Adding roles later" below.
2. **Open Threads only.** Closed and Not confirmed Threads are read-only, **with a way to reopen
   a Thread.** See "Reopening a Thread" below. This one changes the status rules, so it needs
   your OK on the details.
3. **Either role can undo any correction.** The undo is recorded with the role that pressed it.
4. **Reword the mockup's lines** so they say what this build does. See "Wording" below.

## Roles set up per customer (later)

Built: see `2026-11-23-roles-per-customer.md`.

Keep roles as a short **fixed list in one place**, not free text. A role does two jobs: it
signs actions, and it decides what someone may do (only a Manager can send a Thread for
validation; only a Front-line lead can confirm it). Free text would also let people type names,
which the rules forbid.

Founder's direction (2026-11-23): across industries, **each customer (or the seller setting them
up) will define their own roles, and change them over time.** So roles become setup data, like
the trigger rules in `domain_rules.json`, rather than something written into the code.

How that should work, when it is built:

- **A role list per site or domain**, kept with the rest of the setup. Each role has a name
  ("Charge nurse", "Permit coordinator") and **one permission kind**: `manager` (sends Threads on,
  decides, reopens) or `front-line` (confirms or rejects a pattern, adds context). The role picker
  reads the list.
- **The code checks the permission kind, never the role's name.** That is the one change needed
  in `threads.js` and `signalsData.js`, where actions are gated today by the names "Manager" and
  "Front-line lead".
- **Only whoever sets the site up can change the list**, not anyone using the app; otherwise
  someone could give themselves manager rights.
- **Renaming or removing a role never rewrites the past.** Corrections and history keep the word
  they were signed with. A removed role is still shown on old entries; it just can't be picked
  any more.
- **Role names, not people's names.** The setup screen says so, and a new role is checked the
  same way other text is.
- **Rules stay with permission kinds.** For example, "only someone with manager permission can
  reopen" holds however many roles there are.

What stage 5 does now to make this easy later:

- Corrections store the role as a plain word, so a correction signed "Charge nurse" later fits
  the same shape.
- The new checks (who can correct, undo and reopen) go through one small helper that turns a role
  into its permission kind. Today it knows the two roles; later it reads the list.
- The role list itself, the setup screen and moving the existing checks over are a separate
  piece of work after the redesign: it touches every role check, not only the Signals screens.

## Reopening a Thread (approved)

Today a Closed or Not confirmed Thread can't move at all (`threads.js`). Reopening is a new
status rule. I propose:

- **Who:** Managers only. Moving Threads on is already the manager's job, and a front-line lead
  who disagrees can ask a manager. Or both roles, if you prefer.
- **Where it goes:** back to **Under review**, for both Closed and Not confirmed. A front-line
  lead then looks at it again, and from there the usual path applies.
- **A reason is required,** as for every other change of mind. It goes in the history with the
  role and the time.
- **Nothing is wiped.** The earlier decision, outcome and rejection reasons stay, in the Thread
  and in its history. A new decision is added after them, rather than overwriting them.
- **New records** can be added again once it's reopened, the same as any open Thread. The pipeline
  still can't reopen a Thread by itself; only a person can.
- **Button:** "Reopen Thread", in the header of a Closed or Not confirmed Thread. It opens a
  one-line reason form, like "Not a real pattern" does.

Detail for the build: today `decision` and `outcome` each hold one value. To keep the earlier
one, a reopened Thread moves them into `earlier_decisions` (a list) **at the moment it is
reopened**, together with the review date and who reopened it, when and why. (Built this way
rather than waiting for the next decision, so a reopened Thread never shows an old decision as
if it were current.) The Thread file stays readable for older Threads that don't have the list.

## Wording

The mockup's panel "How corrections are used", reworded to say only what happens today:

- Saved as staff input, signed with your role and the time. The records and Threadline's draft
  are never changed.
- They stay with this Thread and are shown again after every update. Threadline's analysis
  doesn't use them yet.
- Nothing you write here is sent to the AI.

## Tests to write first (once this is approved)

- Each kind saves with role, time, reason and `Experiential`, and adds a history line.
- Rejected: no role, a role outside `ROLES`, no reason, empty cause text, an unknown relevance,
  a time range with start after end, or a correction on a Closed or Not confirmed Thread.
- Reopening: only from Closed or Not confirmed, only by a Manager, reason required, goes to
  Under review, keeps the earlier decision, outcome and rejections, and corrections can be
  made again afterwards.
- Runs, windows, files and records are unchanged after saving and after undo.
- Corrections survive `updateThread`, and their IDs keep counting after an undo.
- Undo sets `undone`, never removes the correction, and can't undo the same one twice.
- A Thread saved without `corrections` loads and corrects normally.
- "Latest active mark wins" for a record with several marks.
- The pipeline's input is identical with and without corrections.
