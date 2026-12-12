# Integrations architecture: how Threadline connects to an organization's systems

*December 12, 2026. A plan for later, agreed in conversation with the founder. Nothing here is
built yet, and no live connection is part of the prototype. "Threadline" is a working name.*

## In short

Threadline is built in layers. The "brains" (the engine) sits in the middle as its own service,
with one API in front of it. The Threadline app is the first way in; alerts in Teams or Outlook,
and an assistant connector (MCP), come later on the same API. Data comes in through read-only
connectors that only see what the program has chosen to share.

If one thing has to come first, it is the standalone app, because it is the only place the map,
the review queue and the planning mode can be shown in full, and it can be demoed with synthetic
data today.

## The layers

```
 Sources                Connectors              Core engine              API          Ways in
 ─────────              ──────────              ───────────              ───          ───────
 Incident systems  ┐                       ┌─ Pattern engine      ┐                ┌─ Threadline app (first)
 Microsoft 365,    │   Read-only,          │                      │                │   map, review, planning
 Google, Slack     ├─▶ scoped to the   ───▶├─ Evidence store and  ├─▶ Threadline ─▶├─ Teams or Outlook alerts
 Workforce data    │   program, file       │   audit trail        │    API         │   (later, link back)
 Feedback surveys  │   export first        │                      │                └─ Assistant connector,
 Documents, BI ... ┘                       └─ Reasoning record    ┘                    MCP (later)
```

1. **Sources.** The systems that already hold the program's reports, notes and numbers (the
   eight groups below).
2. **Connectors.** One small adapter per source. Each is read-only, and each limits what it
   passes on to the program's own data before anything reaches the engine.
3. **Core engine.** Finds patterns, keeps the evidence, and records the reasoning behind every
   flag. The engine's rules (never make anything up, show the reasoning, check each finding
   against its record) live here, so they hold whichever screen the result ends up on.
4. **One Threadline API.** Everything that reads or acts on Threads goes through it, with the
   same role checks for every caller.
5. **Ways in.**
   - **The Threadline app** comes first: the full view, with the map, the review queue and the
     planning mode.
   - **Teams or Outlook alerts** come later: a short card that says what was noticed and links
     back to the full Thread in the app. Decisions are made in the app, where the reasoning and
     audit trail are.
   - **An assistant connector (MCP server)** comes later: lets an organization's approved AI
     assistant ask Threadline questions, through the same API and the same permissions. It
     costs little to add once the API exists.

## Rules every connector follows

- **Opt-in and narrow.** The program (usually the manager with IT) picks exactly what is read:
  a notebook, a folder, a channel, a report type. Nothing is read by default.
- **Read-only.** Threadline never writes back into a source system.
- **Never private messages.** No private chats, direct messages or personal mail, in any source.
- **Permission-aware.** A connector sees only what the program is allowed to see, and a person
  in Threadline sees only their own program (scope is a permission, not a filter).
- **Health privacy and Canadian data residency.** Each source goes through a privacy review
  before it is switched on. Data is processed and stored in Canada. People's names are removed
  or masked before records are stored, as the engine already does for its output.
- **Every flag traceable.** Each finding links back to the exact record, file and version it
  came from.
- **File exports before live connections.** A pilot starts with scheduled exports (for
  example a CSV from the incident system), which are much easier for an organization to approve.
  Live connections come once the pilot has earned trust.

## The eight groups of sources

| Group | Examples (healthcare) | Examples (energy) | First wave? |
| --- | --- | --- | --- |
| 1. Incident and safety systems | RLDatix | Intelex, Cority, Enablon | Yes |
| 2. Collaboration | Microsoft 365 (Teams, OneNote, Outlook), Google Workspace, Slack, meeting transcripts | Same | Yes (channels and folders the program picks) |
| 3. Documents and knowledge | SharePoint, Confluence, Notion, Box: policies, committee minutes | Same | Later |
| 4. Workforce data | Scheduling, overtime, sick time, turnover (UKG, Workday) | Same | Yes |
| 5. Feedback | Patient experience surveys, complaints, staff engagement surveys (Qualtrics) | Staff surveys, contractor feedback | Yes |
| 6. Operations | Power BI or Tableau dashboards, wait times | SAP or Maximo maintenance, production dashboards | Later |
| 7. Tickets and requests | ServiceNow, Jira: repeated equipment or IT problems | Same | Later |
| 8. Standards | Accreditation Canada, the program's own policies | CSA, the AER, the site's procedures | Reference material, already in setup |

**Patient charts** (Epic, Connect Care) are the hardest to reach and the most sensitive, so they
come last, after everything above has a track record.

**Why this first wave:** together, incidents, collaboration, workforce data and feedback show
what happened, what people said about it, and the conditions around it. That is enough to find
the patterns Threadline is for.

## Where the prototype stands today

A code review on 2026-12-12 (read only) looked at how far the current code is from this plan.

- **The engine already runs without the screens.** `scripts/evaluate.js` runs the real "Check
  now" in Node with an in-memory store, so the headless engine is close.
- **There is already a seam for connectors.** `src/monitor.js` reads new files through an `io`
  object (`listIncoming`, `readIncoming`, `archiveIncoming`). A file-export connector would be
  one more `io`, so today's behaviour can stay the same.
- **What stands in the way of a service:** `src/storage.js` needs the Mac app's file access as
  soon as it loads; `src/notify.js` and `src/extract.js` only work in a window; roles are held in
  one shared variable in `src/threads.js`; and the "Check now" flow itself lives in a screen file
  (`src/signals-setup.js`). Dates use the computer's own time zone.
- **The audit trail is a good start.** Each run keeps its steps, the record ids it used, what the
  checks removed and why, and the history of who did what. Missing for "every flag traceable":
  which model, prompt and settings were used; a fingerprint (hash) of each record, so a quote can
  be checked again later; and a log that can't be edited after the fact.
- **Records carry no origin** beyond a file name, and a corrected report with the same id is
  ignored today (the first copy wins).

## A connector, in code terms (for later)

The smallest shape that fits today's code:

```
RecordSource
  id, kind ("file-export" first), program, domain, allowedFields
  listIncoming()            -> batch names
  readIncoming(batch)       -> { text, received_at, sha256 }
  toRecords(batch, text)    -> records (maps the vendor's fields; drops any field not allowed)
  archiveIncoming(batch)

Each record gains: origin { connector_id, batch, row, sha256, received_at, record_version }
```

The default `toRecords` is today's `parseRecordFile`, so nothing changes until a real connector
is added.

## Suggested order, when the time comes

1. Write down the record format (a JSON Schema) with the origin fields and an allowed-fields
   list per source type. Small.
2. Save a run record on every run: model, prompt and schema versions, settings, and a hash of
   each input record. Small to medium.
3. Split file access into a record source and a Thread store, pass roles and settings into each
   call, and move "Check now" into the engine. Medium.
4. Build the first file-export connector, an incident-system CSV, with field mapping and names
   removed before anything is stored. Medium.
5. Add an append-only event log so the audit trail can't be quietly changed. Medium to large.
6. Wrap the engine in a small API service with real sign-in, hosted in Canada. Large.
7. Then the alerts in Teams or Outlook, and the assistant connector, on that API.

## A question for customer discovery

Would a manager rather open a dashboard, or get flagged patterns inside the tools they already
use? Their answers should decide which way in is built out after the app.

## In the concept walkthrough

Setup's first screen, "Connect your sources", now shows this plan with sample content: how the
layers fit together, the source groups with a status for each (Pilot, Planned, Later), and the
scoping step where the program picks exactly what is read. It is sample content only and says so.
