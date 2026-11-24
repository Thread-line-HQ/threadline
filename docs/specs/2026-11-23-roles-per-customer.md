# Roles set up per customer: design note (for the founder's OK)

Follows "Roles set up per customer (later)" in `2026-11-23-corrections-storage.md`. Branch:
`signals-configurable-roles`, cut from `signals-redesign` (where `permissionOf` lives).
No code until this is approved.

## What changes for people

- The role picker in Signals mode shows the roles this customer set up ("Charge nurse",
  "Unit manager", …) instead of the fixed "Manager" and "Front-line lead".
- What each role may do is the same as today, decided by its **permission kind**:
  `manager` (send for validation, decide, ask for information, set aside, outcome review, reopen)
  or `front-line` (confirm, doesn't match, add context). Both kinds can add and undo corrections,
  as today.
- Nothing already saved changes. A Thread signed "Front-line lead" last week still says
  "Front-line lead", even after that role is renamed or removed.

## Where the role list lives

A new setup file, **`data/roles.json`**, next to `domain_rules.json` in the packaged setup data.

Not inside `domain_rules.json`, on purpose: the app copies that file into its own folder and
lets anyone edit it from the house-rules screen (and later changes in the packaged copy don't
reach fields the user already has). Roles must not be editable from inside the app, or someone
could give themselves manager permission.

So `roles.json` is **read-only to the app**: read from the packaged setup at every start, never
copied, never written. Changing the list means changing the setup and shipping it (or restarting
after the seller replaces it).

## Its shape

```json
{
  "note": "Role names only, never people's names. Set by whoever sets Threadline up for this customer; the app never edits this file.",
  "default": [
    { "name": "Manager", "permission": "manager" },
    { "name": "Front-line lead", "permission": "front-line" }
  ],
  "domains": {
    "Healthcare": [
      { "name": "Unit manager", "permission": "manager" },
      { "name": "Charge nurse", "permission": "front-line" }
    ]
  }
}
```

- **Per domain**, with a `default` list for any domain that has none. Threads already carry
  their domain, so each check uses the list for that Thread's domain.
- Each role: a `name` and **exactly one** `permission`, `manager` or `front-line`. Nothing else.
- The file we ship keeps today's two roles as the `default`, so nothing changes until a customer
  sets their own.

## Checked when the app reads it

A bad entry is left out and the reason is shown in Signals mode; it is never silently guessed.

- `permission` must be `manager` or `front-line`.
- `name`: not empty, at most 40 characters, not repeated in the same list (ignoring case).
- `name` must pass the same people's-names check the app already runs on model output
  ("Dr. Patel", "J. Miller" are refused; "Charge Nurse" is fine).
- A list with no `manager` role or no `front-line` role gets a warning: Threads in that domain
  could not move past Under review.
- If the file is missing or unreadable, the app falls back to today's two roles and says so.

## Who may change it

Only whoever sets the site up (the seller or the customer's admin), by editing `roles.json` in
the setup. **No screen in the app changes roles** in this piece of work. A setup screen can come
later, once there is some way to know who is the admin; until then a screen would let anyone
promote themselves.

Honest limit: Threadline is a desktop app with no sign-in, so someone with access to the app's
own files could still edit them. This keeps role changes out of the app, which is what the spec
asks; it is not protection against someone editing files on the computer.

## Renaming and removing

- History, decisions, outcomes, context notes and corrections store the role as a plain word.
  They are **never rewritten**, so a rename or removal leaves the past exactly as signed.
- A removed or renamed role can't be picked any more. If it was the role someone had picked
  (remembered between sessions), the picker goes back to "Choose a role…".
- An old entry whose role is no longer in the list is still shown with its word. It is not
  re-judged: permissions are only checked when someone acts.

## In the code

- **`permissionOf(role, domain)`** in `src/threads.js` reads the list (set once at start from
  `roles.json`; today's two roles if none). It is the only place that turns a role into a kind.
- Every check moves from role names to permission kinds:
  - `threads.js`: "Send for validation", "Not a real pattern", "Need more information",
    "Record a decision", "Outcome review", "Close" need `manager`; "Confirm pattern",
    "Doesn't match" need `front-line`; "Add context", corrections and every status change need
    a role from the list; "Reopen" needs `manager` (already so).
  - `signalsData.js` `headerActions`: picks the buttons by permission kind.
  - `signals-ui.js`: the three places that compare with "Front-line lead" or "Manager" (which
    tab shows the review card, the manager's note) use the kind; the picker reads the list.
- Error messages name the kind, not a role: `"Confirm pattern" needs front-line permission.`
- Wording like "a manager can reopen it" stays: it describes the kind, not a role name.
- The history note "Front-line lead confirmed the pattern" becomes "Pattern confirmed" (the
  entry is already signed with the role).
- No new dependencies. Roles found in the records themselves (pressures, suggested reviewers)
  are a different thing and are not touched.

## Tests first

Written before the code, with `node --test`:

- Reading the list: good file; each kind of bad entry left out with a reason; missing file
  falls back; a domain without its own list uses `default`.
- `permissionOf` for custom roles, unknown roles, and a role that exists in one domain only.
- Every action in `threads.js` allowed or refused by kind, using custom role names.
- `headerActions` gives the same buttons to "Charge nurse" as to "Front-line lead".
- A Thread signed with a role that was later renamed or removed: its history and corrections
  are unchanged and still shown; the old role can no longer act.

## Questions for you

1. **Per domain** (with a default) is what I propose. Do you also want **per site** (a
   location, like one ED) now, or later? It fits the same file as a `sites` section.
2. Is "change the setup and ship it" enough for now, or must the seller be able to change roles
   on a customer's computer without a new build? If so, the app would also read a `roles.json`
   placed in its own data folder, which wins over the packaged one (still never written by the
   app).
