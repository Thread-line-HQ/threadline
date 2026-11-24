# Roles set up per customer: design (approved 2026-11-23, built)

Follows "Roles set up per customer (later)" in `2026-11-23-corrections-storage.md`. Branch:
`signals-configurable-roles`, cut from `signals-redesign` (where `permissionOf` lives).
Approved by the founder on 2026-11-23 and built on this branch.

Revised 2026-11-23 after the founder's answers: **the setup screen is in this piece of work**;
the name check stays as proposed; SSO and the organization's own directory come later (see the
end); reading a role file dropped onto a customer's computer is not decided yet.

## What changes for people

- The role picker in Signals mode shows the roles this customer set up ("Charge nurse",
  "Unit manager", …) instead of the fixed "Manager" and "Front-line lead".
- What each role may do is the same as today, decided by its **permission kind**:
  `manager` (send for validation, decide, ask for information, set aside, outcome review, reopen)
  or `front-line` (confirm, doesn't match, add context). Both kinds can add and undo corrections,
  as today.
- Whoever sets the site up has a **Roles setup screen**, locked with a setup passcode.
- Nothing already saved changes. A Thread signed "Front-line lead" last week still says
  "Front-line lead", even after that role is renamed or removed.

## Where the role list lives

- **The starting list** ships with the setup data, in a new file **`data/roles.json`** next to
  `domain_rules.json`. The file we ship has today's two roles, so nothing changes until a
  customer sets their own.
- **Once someone saves from the setup screen**, the list is kept in `roles.json` in the app's
  own data folder, and that copy is used from then on.
- Not inside `domain_rules.json`, on purpose: anyone can edit that file from the house-rules
  screen, and roles must only change behind the setup passcode, or someone could give
  themselves manager permission.

## Its shape

```json
{
  "note": "Role names only, never people's names.",
  "default": [
    { "name": "Manager", "permission": "manager" },
    { "name": "Front-line lead", "permission": "front-line" }
  ],
  "domains": {
    "Healthcare": [
      { "name": "Unit manager", "permission": "manager" },
      { "name": "Charge nurse", "permission": "front-line" }
    ]
  },
  "passcode": { "salt": "…", "hash": "…" },
  "changes": [
    { "time": "2026-11-24T09:12:00Z", "change": "Healthcare: renamed \"Charge RN\" to \"Charge nurse\"" }
  ]
}
```

- **Per domain**, with a `default` list for any domain that has none. Threads already carry
  their domain, so each check uses the list for that Thread's domain.
- Each role: a `name` and **exactly one** `permission`, `manager` or `front-line`. Nothing else.
- `passcode`: only a salted hash of the setup passcode, never the passcode itself.
- `changes`: a short log of every change made on the setup screen (added, renamed, removed,
  permission changed, passcode changed), with the time. Signed "Setup", never with a name.

## The setup screen

Opened from a **"Set up roles…"** link beside the role picker in Signals mode. It looks and works
like the house-rules window people already know.

- **Locked first.** It asks for the setup passcode. A wrong passcode shows nothing of the list's
  editing controls. After saving or closing, it locks again.
- **A domain menu** at the top: "All domains (default)" and each domain from the setup. Picking
  a domain with no list of its own offers "Give Healthcare its own roles", which starts from a
  copy of the default.
- **One row per role:** the name, a choice of *Manager permission* or *Front-line permission*
  (with one line under each saying what it allows), and a Remove button.
- **Add a role:** a name and a permission. The screen says, under the name box: "Role names
  only, never people's names."
- **Rename** by editing the name. **Remove** asks once: "Old Threads keep this role's name. It
  just can't be picked any more."
- **Save** checks the whole list (below) and shows each problem beside its row; nothing is saved
  until it passes. Saving writes the list and a line in the change log, and the role picker
  updates at once.
- **Change passcode**, and a short "Recent changes" list from the log.

### Setting the passcode

- The seller sets it while preparing the setup: the shipped `data/roles.json` carries its hash
  (a small script, `scripts/set-setup-passcode.js`, now `desktop/scripts/set-setup-passcode.js`, writes it; no new dependencies).
- A passcode needs at least 8 characters.
- If the shipped setup has no passcode, the screen's first opening asks to create one, and warns
  that whoever creates it controls the roles.
- A forgotten passcode can't be recovered in the app; the seller resets it by shipping a new
  setup file.
- Hashing uses the browser's own Web Crypto (PBKDF2), which Node's tests also have.

## Checked on every save, and when the app reads the list

- `permission` must be `manager` or `front-line`.
- `name`: not empty, at most 40 characters, not repeated in the same list (ignoring case).
- `name` must pass the same people's-names check the app already runs on model output
  ("Dr. Patel", "J. Miller" are refused; "Charge Nurse" is fine).
- Each list needs at least one `manager` role and one `front-line` role. The screen won't save a
  list without both, because Threads in that domain could not move past Under review.
- When reading: a bad entry is left out and the reason is shown in Signals mode, never silently
  guessed. If no list can be read at all, the app uses today's two roles and says so.

## Who may change it

Only someone with the setup passcode, on the setup screen. People choosing a role in Signals
mode can't change the list.

Honest limit: Threadline is a desktop app with no sign-in, so the passcode keeps role changes
away from people using the app, but someone with access to the app's own files on the computer
could still edit them. SSO (below) is the real fix.

## Renaming and removing

- History, decisions, outcomes, context notes and corrections store the role as a plain word.
  They are **never rewritten**, so a rename or removal leaves the past exactly as signed.
- A removed or renamed role can't be picked any more. If it was the role someone had picked
  (remembered between sessions), the picker goes back to "Choose a role…".
- An old entry whose role is no longer in the list is still shown with its word. It is not
  re-judged: permissions are only checked when someone acts.

## In the code

- **`src/roles.js`** (new, no screen code, fully tested): reads and checks a role list, hashes
  and checks the passcode, and describes a change for the log. The screen is
  `src/roles-setup-ui.js`.
- **`permissionOf(role, domain)`** in `src/threads.js` reads the current list (today's two roles
  if none). It stays the only place that turns a role into a kind.
- Every check moves from role names to permission kinds:
  - `threads.js`: "Send for validation", "Not a real pattern", "Need more information",
    "Record a decision", "Outcome review", "Close" need `manager`; "Confirm pattern",
    "Doesn't match" need `front-line`; "Add context", corrections and every status change need
    a role from the list; "Reopen" needs `manager` (already so).
  - `signalsData.js` `headerActions`: picks the buttons by permission kind.
  - `signals-ui.js`: the three places that compare with "Front-line lead" or "Manager" use the
    kind; the picker reads the list; the setup screen lives here.
  - `storage.js`: load and save `roles.json` (app data first, then the shipped one).
- Error messages name the kind, not a role: `"Confirm pattern" needs front-line permission.`
- Wording like "a manager can reopen it" stays: it describes the kind, not a role name.
- The history note "Front-line lead confirmed the pattern" becomes "Pattern confirmed" (the
  entry is already signed with the role).
- The people's-names check moved from `llm.js` into `src/names.js`, so model output and role
  names use the same one.
- The browser preview (`scripts/preview/`, now `web/`) has the setup screen too; `?roles=healthcare` tries a
  Healthcare list of its own. Nothing there is saved to disk.
- No new dependencies. Roles found in the records themselves (pressures, suggested reviewers)
  are a different thing and are not touched.

## Tests first

Written before the code, with `node --test`:

- Reading the list: good file; each kind of bad entry left out with a reason; nothing readable
  falls back to the two roles; a domain without its own list uses `default`; the app-data copy
  wins over the shipped one.
- Saving: refused without a manager and a front-line role, with a repeated name, with a
  person's name; a good save adds a line to the change log.
- Passcode: right one opens, wrong one doesn't; the file holds only the hash.
- `permissionOf` for custom roles, unknown roles, and a role that exists in one domain only.
- Every action in `threads.js` allowed or refused by kind, using custom role names.
- `headerActions` gives the same buttons to "Charge nurse" as to "Front-line lead".
- A Thread signed with a role that was later renamed or removed: its history and corrections
  are unchanged and still shown; the old role can no longer act.

## Later: SSO and the organization's own directory (not in this piece)

The founder wants this to work with the organization's own systems down the road. How this
design leaves room for it:

- **Sign-in through the organization's SSO** (Okta, Microsoft Entra ID, Google Workspace and
  similar) would replace the setup passcode: people in an "admin" group the organization
  chooses can open the setup screen.
- **Roles from the organization's directory.** SSO usually tells an app which groups someone is
  in. The setup screen would map each group to a Threadline role ("ED charge nurses" →
  "Charge nurse"), and the picker would offer only the roles a person's groups allow. If an
  organization keeps this in its own database instead, the same mapping reads from there.
- **Still roles, never names.** SSO knows who someone is; Threadline would use that only to
  decide which roles they may pick, and would keep signing Threads with the role alone.
- What stays the same: the list's shape (name and one permission kind) and `permissionOf` as the
  one place that turns a role into a kind. Only where the list comes from, and who may change
  it, would change.

## Still open

- **Per site** (a location, like one ED) as well as per domain: later, unless you want it now.
  It fits the same file as a `sites` section.
- **A role file dropped onto a customer's computer** without using the screen or a new build:
  not decided. Nothing here blocks it; the app already reads `roles.json` from its own data
  folder first.
