# Signals: a one-page guide

**Threadline notices, drafts and routes.**

Signals watches approved operational records (flow exports, permit logs, incident reports,
complaints, near-miss reports and policies) for patterns in flows, queues and capacity. It
never tracks, scores or names individuals.

## How a Thread starts

When records cross a domain's trigger (for example bed occupancy above 90% **and**
room-to-physician time above 45 minutes), Threadline drafts a **Thread**: a possible pattern,
a short card for the front line, a brief for the manager, and a map. Each time window where the
trigger fires is one **occasion**.

## What you see

**The list** (left): each Thread with its status and, for example, *"Medium confidence, seen on
2 occasions"*. Threads seen on more occasions (10+, 20+, …) move up the list.

**The front-line review card**: what Threadline noticed, why it may matter, possible options,
how many records support it, and one question: *"Does this match what you see on shift?"*

**The manager brief**: the pattern, **What the records say** (each finding with the exact words
or figures from the record it came from), contributing factors, the gap between policy and
practice, a pressure map (which roles carry pressure, and where it may shift), other
explanations, open questions, the options and a suggested recommendation.

**The Thread map**: the same reasoning as a picture. Shape shows the kind of thing (record,
policy, condition, role, effect, option); colour shows its trust label; dashed means unconfirmed.

**A Thread's page** reads in the order you'd decide: 1 What happened, 2 Is it real?, 3 Why it
happens, 4 What could be done, 5 Decide, then the full detail, folded. The bar at the top jumps
between them. Each part says where it comes from: *Threadline's draft* (the AI's wording,
checked against the records), *From the records*, *Checked by code*, or *From people*. Your
buttons sit in a blue **Needs your review** panel when your role can act; when it's another role's turn,
the panel says so.

**Trace** (beside Signals at the top) is where you ask questions across documents, with every
answer citing its passage. **Start a conversation in Trace** (under *Is it real?*) opens a
Thread's records there. A conversation started from a Thread links back to it, and **Add a
finding to the Thread** saves what you found, in your own words, as context from staff with your
role. The AI's answers are never copied in. The Thread lists its conversations, and a Thread
someone has looked into is marked *Traced*.

## Who does what

Choose your role at the top (**Acting as**). Buttons only work for the right role, at the right
step; a greyed-out button says why.

Each site sets up its own roles ("Charge nurse", "Unit manager", …), and each role has one
permission: **manager** or **front-line**. The table below says which permission each step needs.
To change the roles, use **Set up roles…** beside the role picker; it asks for the setup passcode,
so only whoever sets Threadline up for the site can change them. Renaming or removing a role
never changes Threads already signed: they keep the role they were signed with.

| Step | Who | Buttons |
| --- | --- | --- |
| Threadline drafts a Thread | (automatic) | Status **Inferred**, or **Flagged** if it's Medium+ confidence with a safety-relevant condition, or it keeps recurring (10+ occasions) |
| Send it to the front line | Manager permission | **Send for front-line validation** → *Under review* |
| Say whether it's real | Front-line permission | **Confirm pattern** → *Validated pattern*; **Doesn't match what I see** → *Not confirmed*. Either permission: **Add context** (saved as Experiential, with your role) |
| Decide | Manager permission | **Accept recommendation** or **Choose another option** (or none) → *Decision recorded*. Only after a front-line lead has confirmed. Nothing is applied: carrying it out is up to the team. |
| Look back | Manager permission | **Start outcome review** (usually on or after the review date shown) → *Outcome review due*; **Record outcome** (what happened, did it help) → *Closed* |
| Any time | Manager permission | **Request more information**; **Not a real pattern** (the reason is saved to tune the trigger) |
| Any time | Anyone | **Start a conversation in Trace** (opens the records in Trace, with citations); from there, **Add a finding to the Thread** (saved as Experiential, with your role) |
| Same pattern twice | Manager permission | **Same pattern as another Thread…** (in Decide): this Thread closes and points to the one you choose, with your reason; later occasions of its pattern are recorded there. **Undo join…** puts it back the way it was |

### After a decision

- **Found since the decision.** Once a decision is recorded, new occasions of the same pattern,
  and new records nearby, are listed under **Before and after the decision** in Decide. Then the
  Thread is analysed again, so its confidence and map stay up to date; the part says when, and
  what the confidence was at the decision. The analysis the decision was made on is kept with
  the Thread. Check it at the outcome review. It never changes the status; it shows in the
  digest, and it is flagged when the new records show a safety-relevant condition (within the
  daily flag limit).
- **Seen again after closing.** If the pattern comes back after a Thread was closed (or set aside
  as not confirmed), Threadline starts a new Thread that says so and links to the old one. The
  old Thread is never reopened by itself.
- **Waiting too long.** An open Thread that has waited 7 days or more for the next step (from the
  outcome review date, once a decision is recorded) says so on its page, on the Overview and in
  the digest. It's a reminder only.

## What the labels mean

| Label | Means |
| --- | --- |
| **Authoritative** | From an approved policy, guideline or SOP |
| **Observed** | From a record of what happened: flow data, an incident, a complaint, a near miss |
| **Experiential** | Context a person added, on the Thread or from Trace (only people can add this) |
| **Historical** | Past decisions or outcomes (only people can add this) |
| **Inferred** | Proposed by Threadline and not confirmed: treat it as a question |
| **Suggested** | An option or recommendation: a person decides |

**Confidence** (Low, Medium, High) is worked out by a fixed rule: High needs two or more kinds of
record agreeing in more than one time window. *"Low confidence, seen on 5 occasions"* means: this
keeps happening, and nobody has confirmed why yet. Recurrence never changes the confidence label.

## How Threadline keeps itself honest

Before you see anything, code checks what the AI wrote against the records:

- every finding must quote its record exactly, or give the record's own figures;
- every number in the text must be in the records it describes;
- trust labels must match what's cited;
- a claim that can't be checked gets one chance to be fixed; if it still fails, it's **removed or
  replaced**, never kept quietly. The brief lists everything under **Removed or replaced as
  unverified**, and its one-line summary says how many things were checked.

What isn't checked yet: whether the *wording* of a claim matches the record (only its numbers and
labels are). Read **Inferred** items, and anything that sounds more certain than the records, as
questions for the people who know the work.

All records in this prototype are synthetic.
