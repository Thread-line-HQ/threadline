/* Threadline concept walkthrough: sample content.
   All programs, sites, people and numbers are invented for illustration. */
const CONTENT = {
  layers: [
    { name: "Your sources", icon: "database", lines: ["Incident reports, Microsoft 365 or Google, workforce, feedback"] },
    { name: "Connectors", icon: "plug-zap", lines: ["Read-only", "Scoped to your program"] },
    { name: "Core engine", icon: "cpu", lines: ["Pattern engine", "Evidence and audit trail", "Reasoning record"] },
    { name: "Threadline API", icon: "server", lines: ["One way in for every screen", "Same permissions for all"] },
    { name: "Ways in", icon: "layers", ways: [["Threadline app", "First"], ["Teams or Outlook alerts", "Later"], ["Assistant connector (MCP)", "Later"]] }
  ],

  stages: [
    { id: "setup", name: "Set up", screens: ["s2", "s3", "s4", "s5", "s6"] },
    { id: "watch", name: "Watch", screens: ["s7"] },
    { id: "review", name: "Review", screens: ["s8", "s9"] },
    { id: "decide", name: "Decide", screens: ["s10"] },
    { id: "plan", name: "Plan", screens: ["s11", "s12"] },
    { id: "cycle", name: "Do, study, act", screens: ["s13", "s14", "s15"] },
    { id: "keep", name: "Keep and share", screens: ["s16", "s17"] }
  ],

  guide: {
    s1: "This is the whole journey on one page. Each stage is a step a real program would go through, from first connection to a change that sticks.",
    s2: "Threadline reads from the systems a program already uses, through read-only connectors. The program picks exactly what is read, never private chats or personal mail, and nothing connects until a privacy review is done. Pilots start with file exports.",
    s3: "Each person only ever sees their own program. This is a permission, so it cannot be switched off by a filter or a search.",
    s4: "Threadline reads the records and drafts a profile of the program. People confirm or correct it before anything else happens.",
    s5: "Standards are the yardstick. Threadline points to the clause; the program confirms which apply and can upload its own licensed copies.",
    s6: "Threadline groups past reports into themes. For each one, the program says what it means to them. This becomes the baseline.",
    s7: "After setup, new patterns and themes that are getting worse land here, on the primary reviewers' dashboard only.",
    s8: "A Thread reads top to bottom in the order you would decide: what happened, is it real, why, and what could be done.",
    s9: "A supporting reviewer, such as a front-line lead, sees only this Thread as a short card. They can add context but not decide.",
    s10: "Threadline offers options with their sources. You can pick one, adjust it, or write your own.",
    s11: "Threadline drafts the whole improvement cycle. Every field is yours to edit.",
    s12: "When you change one part of the plan, Threadline checks whether the rest still fits and tells you why. It never changes anything itself.",
    s13: "During the test, supporting reviewers log what they see. These notes travel with the results.",
    s14: "On the review date, code compares the results with the baseline. Small samples and possible confounders are flagged.",
    s15: "A second cycle, adjusted from the first. Adopting the change moves the Thread to Watching so any drift is caught.",
    s16: "Everything that happened, who did it and when, in one record. Suited to a quality committee or an audit file.",
    s17: "A shareable report built from the saved record, not rewritten by AI, so it says exactly what the record says."
  },

  versions: {
    /* ---------------------------------------------------------------- GENERAL */
    general: {
      label: "General",
      program: "Operations team, Northgate site",
      thread: "Handoffs missed at shift change",
      you: "Site manager",
      screens: {
        s1: {
          title: "From noticing to a change that sticks",
          sub: "How a program sets up Threadline, and how one pattern becomes a tested, adopted change."
        },
        s2: {
          title: "Connect your sources",
          sub: "Read-only and scoped to your program. Set up with your build team or IT, after a privacy review.",
          plan: "Rollout plan for Northgate site",
          groups: [
            {
              id: "incidents",
              name: "Incident and safety reports",
              icon: "triangle-alert",
              eg: "Incident reporting system",
              status: "Pilot",
              how: "Daily file export",
              scope: [
                {
                  label: "Northgate site, all incident types",
                  kind: "Report filter",
                  on: true
                },
                {
                  label: "Other sites",
                  kind: "Report filter",
                  on: false
                }
              ],
              never: [
                "Personnel and disciplinary files"
              ]
            },
            {
              id: "collab",
              name: "Collaboration",
              icon: "messages-square",
              eg: "Microsoft 365 or Google Workspace, Slack",
              status: "Pilot",
              how: "Channels and folders you pick",
              scope: [
                {
                  label: "Shift huddle notes",
                  kind: "OneNote notebook",
                  on: true
                },
                {
                  label: "Operations team",
                  kind: "Teams channel",
                  on: true
                },
                {
                  label: "Site leadership meeting minutes",
                  kind: "Shared folder",
                  on: false
                }
              ],
              never: [
                "Private chats and direct messages",
                "Personal mail and personal drives"
              ]
            },
            {
              id: "workforce",
              name: "Workforce",
              icon: "calendar-clock",
              eg: "Scheduling, overtime, sick time, turnover",
              status: "Pilot",
              how: "Weekly file export",
              scope: [
                {
                  label: "Shift schedules and overtime, totals by shift",
                  kind: "Report",
                  on: true
                },
                {
                  label: "Sick time, totals by team",
                  kind: "Report",
                  on: true
                }
              ],
              never: [
                "Individual pay, health or leave details"
              ]
            },
            {
              id: "feedback",
              name: "Feedback",
              icon: "message-circle",
              eg: "Customer feedback, staff engagement surveys",
              status: "Pilot",
              how: "Monthly file export",
              scope: [
                {
                  label: "Customer feedback for Northgate",
                  kind: "Survey",
                  on: true
                },
                {
                  label: "Staff engagement survey, team results",
                  kind: "Survey",
                  on: true
                }
              ],
              never: [
                "Answers that can identify a person"
              ]
            },
            {
              id: "standards",
              name: "Standards",
              icon: "book-open",
              eg: "Your procedures, your regulator, management system standards",
              status: "Pilot",
              how: "Uploaded and referenced by clause",
              scope: [
                {
                  label: "Your shift handover procedure",
                  kind: "Document",
                  on: true
                }
              ]
            },
            {
              id: "docs",
              name: "Documents and knowledge",
              icon: "folder-open",
              eg: "SharePoint, Confluence, Notion, Box",
              status: "Planned",
              how: "Live connection, after the pilot",
              scope: [
                {
                  label: "Policy and procedure library",
                  kind: "Site",
                  on: true
                },
                {
                  label: "Quality committee folder",
                  kind: "Folder",
                  on: true
                }
              ]
            },
            {
              id: "ops",
              name: "Operations",
              icon: "gauge",
              eg: "Power BI or Tableau dashboards, service times",
              status: "Planned",
              how: "Daily file export",
              scope: [
                {
                  label: "Dispatch times dashboard",
                  kind: "Dashboard",
                  on: true
                }
              ]
            },
            {
              id: "tickets",
              name: "Tickets and requests",
              icon: "ticket",
              eg: "ServiceNow or Jira",
              status: "Later",
              how: "Live connection",
              scope: [
                {
                  label: "Equipment and facilities requests",
                  kind: "Queue",
                  on: true
                }
              ]
            }
          ],
          note: "End users never handle connections. Each source is reviewed for privacy before it is switched on, and pilots start with file exports."
        },
        s3: {
          title: "Scope to your program",
          sub: "You see your program's records. Nothing else.",
          inScope: ["Northgate site", "Operations team", "Day, evening and night shifts"],
          outScope: ["Other sites", "Other departments", "Personnel files"],
          note: "Scope is enforced as a permission on every screen, search and export."
        },
        s4: {
          title: "Your program profile",
          sub: "Drafted from 1,240 records. Confirm or correct before going further.",
          groups: [
            { label: "Areas", items: ["Front counter", "Warehouse floor", "Dispatch"] },
            { label: "Roles", items: ["Site manager", "Shift lead", "Coordinator", "Floor staff"] },
            { label: "Common report types", items: ["Handoff gaps", "Equipment delays", "Communication", "Safety near-miss"] },
            { label: "Local terms", items: ["\"Turnover\" means shift handoff", "\"Board\" means the shift status board"] }
          ]
        },
        s5: {
          title: "Standards to measure against",
          sub: "Referenced by clause. Licensed text stays with your organization.",
          items: [
            { name: "Your shift handover procedure", ref: "Section 3, Handover content", why: "Matches 170 handoff reports", state: "Confirmed" },
            { name: "Your sector regulator's requirements", ref: "By reference", why: "Applies to all safety near-misses", state: "Confirmed" },
            { name: "A management system standard", ref: "Licensed copy needed", why: "Suggested from your profile", state: "Upload your copy" }
          ]
        },
        s6: {
          title: "Set your baseline",
          sub: "Themes from the last 12 months. Tell Threadline what each one means to you.",
          themes: [
            { name: "Handoffs missed at shift change", noun: "reports", src: "Incident reports", desc: "Tasks and callbacks not passed on at shift change, mostly evening to night.", count: 170, span: "Nov to Oct", trend: [13, 14, 13, 15, 14, 13, 14, 15, 14, 13, 14, 18], pick: "dig" },
            { name: "Equipment delays on the warehouse floor", noun: "reports", src: "Incident reports", desc: "Scanner and forklift downtime slowing picks; steady all year.", count: 96, span: "Nov to Oct", trend: [8, 7, 9, 8, 8, 7, 9, 8, 8, 9, 8, 7], pick: "normal" },
            { name: "Unclear instructions at the front counter", noun: "reports", src: "Customer feedback", desc: "Customers given conflicting directions at the counter; slowly rising.", count: 59, span: "Jan to Oct", trend: [3, 4, 5, 6, 5, 6, 7, 7, 8, 8], pick: "monitor" },
            { name: "Late parcel pickups", noun: "reports", src: "Incident reports", desc: "Carrier delays during a summer contract change; none since August.", count: 12, span: "Jun to Aug", trend: [4, 5, 3], pick: "not" }
          ]
        },
        s7: {
          title: "Today at Northgate",
          sub: "For primary reviewers: you and one co-reviewer.",
          stats: [
            { label: "New", value: 1 },
            { label: "Getting worse", value: 1 },
            { label: "Watching", value: 4 }
          ],
          items: [
            { kind: "new", name: "Dispatch errors after system update", meta: "11 reports in 9 days", unit: "reports", trend: [0, 0, 0, 0, 0, 0, 4, 7], note: "Started the week the dispatch system was updated." },
            { kind: "worse", name: "Handoffs missed at shift change", meta: "Up 30% on baseline, 3 weeks running", unit: "reports", trend: [3, 4, 4, 5, 4, 5, 4, 5], note: "22 of 31 reports involve the evening to night handoff." },
            { kind: "watch", tone: "normal", name: "Equipment delays", meta: "Steady", unit: "reports", trend: [2, 2, 1, 2, 2, 2, 1, 2], note: "Within the usual range set at baseline." },
            { kind: "watch", tone: "monitor", name: "Unclear instructions", meta: "Weekly summary; no change", unit: "reports", trend: [2, 1, 2, 2, 2, 1, 2, 2], note: "Monitored closely at your request; no change this week." }
          ]
        },
        s8: {
          title: "Handoffs missed at shift change",
          what: "Between Oct 1 and Nov 20, 31 reports describe tasks or customer issues not passed on at shift change. 22 involve the evening to night handoff.",
          real: [
            { text: "31 reports in 7 weeks against a baseline of about 14 a month.", origin: "Checked by code", refs: ["R-1", "R-3"] },
            { text: "The handover procedure lists 6 items; 19 reports name an item that was missed.", origin: "From the records", refs: ["R-2", "R-1"] },
            { text: "4 reports describe one event reported by several people; counted once.", origin: "Checked by code", refs: ["R-3"] }
          ],
          why: [
            { text: "Evening shift ends during peak dispatch, so handoff happens while the board is busy.", origin: "Threadline's draft", refs: ["R-3"] },
            { text: "The handover checklist is on paper at the front counter, not at dispatch.", origin: "From the records", refs: ["R-4"] }
          ],
          could: [
            "Move handoff 15 minutes before peak dispatch",
            "Put the checklist on the shift board",
            "A short huddle with a named handoff owner"
          ],
          reviewers: [
            { name: "You", role: "Site manager, primary" },
            { name: "R. Okafor", role: "Operations lead, primary" }
          ],
          addCandidate: { name: "T. Lindqvist", role: "Evening shift lead" },
          records: [
            { id: "R-1", src: "Incident report", when: "Nov 6, 22:45", text: "Customer callback promised on day shift was never made. It was not mentioned at the night handoff." },
            { id: "R-2", src: "Handover procedure, section 3", when: "Current version", text: "Handoff covers six items: open jobs, callbacks, equipment, safety, staffing and notes." },
            { id: "R-3", src: "Incident report", when: "Nov 14, 22:30", text: "Open dispatch job missed at handoff. Board was busy with peak dispatch at the time." },
            { id: "R-4", src: "Shift lead note", when: "Oct 20", text: "The paper checklist is kept at the front counter. The dispatch team does not see it at handoff." }
          ]
        },
        s9: {
          title: "What T. Lindqvist sees",
          card: {
            headline: "Handoffs missed at shift change",
            ask: "Your manager would like your view on evening to night handoffs.",
            points: [
              "Most missed items are customer callbacks and open dispatch jobs.",
              "Most happen between 22:00 and 23:00."
            ]
          },
          context: "Handoff usually happens at the board while dispatch is still running. Nobody is named to lead it."
        },
        s10: {
          title: "What could be done",
          sub: "Grounded in your procedure and the records.",
          options: [
            { name: "Named handoff owner with a 5-minute huddle", detail: "One person leads handoff using the 6 items, at the board.", source: "Your handover procedure, section 3", effort: "Low", pick: true },
            { name: "Move handoff before peak dispatch", detail: "Start the overlap 15 minutes earlier.", source: "Pattern in 22 of 31 reports", effort: "Medium" },
            { name: "Digital checklist on the shift board", detail: "Replace the paper checklist.", source: "From the records: checklist location", effort: "Higher" }
          ]
        },
        s11: {
          title: "Plan: named handoff owner",
          method: "PDSA cycle 1",
          fields: {
            aim: "Cut missed handoff items from about 9 a week to 3 or fewer by February 28.",
            change: "A named handoff owner runs a 5-minute huddle at the board using the 6 procedure items.",
            test: "Evening to night handoff only, for 2 weeks.",
            prediction: "Missed items fall by half in the first 2 weeks."
          },
          measures: [
            { name: "Missed handoff items per week", type: "Outcome", source: "feed" },
            { name: "Huddles held on time", type: "Process", source: "hand" },
            { name: "Dispatch delays during handoff", type: "Balancing", source: "feed" }
          ],
          owner: "You",
          supports: "T. Lindqvist, evening shift lead",
          start: "Dec 2",
          review: "Dec 16"
        },
        s12: {
          title: "Calibration",
          field: "Test",
          from: "Evening to night handoff only, for 2 weeks.",
          to: "All shift changes, for 2 weeks.",
          note: "Testing all handoffs at once makes the result harder to read.",
          reason: "22 of 31 reports come from the evening to night handoff. Spreading the test across all shifts in 2 weeks would dilute the signal, and the day handoff has too few reports to show a change.",
          suggestion: "Keep the evening test, or test all shifts for 4 weeks."
        },
        s13: {
          title: "During the test",
          sub: "Dec 2 to Dec 16. Logged by supporting reviewers.",
          logs: [
            { who: "T. Lindqvist", when: "Dec 4", text: "Huddle ran 7 minutes. Staff liked having one person lead it." },
            { who: "T. Lindqvist", when: "Dec 9", text: "Two nights the owner was pulled to a dispatch issue; huddle was skipped." },
            { who: "R. Okafor", when: "Dec 12", text: "Callbacks are being picked up. Open jobs still slip sometimes." }
          ]
        },
        s14: {
          title: "Cycle 1 results",
          measure: "Missed handoff items per week",
          better: "lower",
          aim: 3,
          baseline: [9, 8, 10, 9, 11, 9],
          test: [6, 7],
          result: "Down from a median of 9 to 6.5 a week. Better, but not yet at the aim of 3.",
          flags: [
            "Only 2 weeks of test data. Read with care.",
            "Huddle skipped on 2 nights (from observations). Those nights had 4 of the 13 misses."
          ],
          balance: "Dispatch delays during handoff: no change.",
          adapt: "Add a backup handoff owner so the huddle never skips."
        },
        s15: {
          title: "Cycle 2 results",
          test2: [4, 3, 3, 2],
          result: "Median of 3 a week over 4 weeks. Meets the aim.",
          flags: ["Huddle held on 27 of 28 nights."],
          adopted: "Adopted. The Thread moves to Watching; Threadline will flag it if misses rise again."
        },
        s16: {
          title: "Thread record",
          entries: [
            { when: "Nov 21", who: "Threadline", what: "Flagged: handoffs up 30% on baseline" },
            { when: "Nov 22", who: "You", what: "Reviewed; confirmed it is real" },
            { when: "Nov 22", who: "You", what: "Added T. Lindqvist as supporting reviewer" },
            { when: "Nov 23", who: "T. Lindqvist", what: "Added context on board timing" },
            { when: "Nov 25", who: "You", what: "Chose: named handoff owner" },
            { when: "Nov 26", who: "You", what: "Approved plan, cycle 1 (kept the focused test after calibration)" },
            { when: "Dec 12", who: "R. Okafor", what: "Logged an observation during the test" },
            { when: "Dec 16", who: "You", what: "Cycle 1 studied; adapted with backup owner" },
            { when: "Jan 13", who: "You", what: "Cycle 2 studied; adopted" },
            { when: "Jan 13", who: "Threadline", what: "Moved to Watching" }
          ]
        },
        s17: {
          title: "Shareable report",
          to: "Quality committee",
          summary: "Missed handoff items fell from a median of 9 to 3 a week after introducing a named handoff owner with a backup. Adopted on January 13.",
          sections: ["What happened", "Evidence and checks", "Decision and plan", "Cycle 1 and 2 results", "Who did what, and when"]
        }
      }
    },

    /* ---------------------------------------------------------- EMERGENCY */
    ed: {
      label: "Emergency department",
      program: "Emergency department, Lakeview Hospital",
      thread: "Delayed reassessment of patients waiting after triage",
      you: "Patient care manager",
      screens: {
        s1: {
          title: "From noticing to a change that sticks",
          sub: "How an emergency department sets up Threadline, and how one pattern becomes a tested, adopted change."
        },
        s2: {
          title: "Connect your sources",
          sub: "Read-only and scoped to your department. Set up with your build team or IT, after a privacy review.",
          plan: "Rollout plan for Lakeview Hospital ED",
          groups: [
            {
              id: "incidents",
              name: "Incident and safety reports",
              icon: "triangle-alert",
              eg: "Safety reports (for example, RLDatix)",
              status: "Pilot",
              how: "Daily file export",
              scope: [
                {
                  label: "Emergency department, all event types",
                  kind: "Report filter",
                  on: true
                },
                {
                  label: "Inpatient units",
                  kind: "Report filter",
                  on: false
                }
              ],
              never: [
                "Reporter names (removed before storage)"
              ]
            },
            {
              id: "collab",
              name: "Collaboration",
              icon: "messages-square",
              eg: "Microsoft 365 (Teams, OneNote, Outlook) or Google Workspace",
              status: "Pilot",
              how: "Channels and folders you pick",
              scope: [
                {
                  label: "ED safety huddle notes",
                  kind: "OneNote notebook",
                  on: true
                },
                {
                  label: "ED charge nurses",
                  kind: "Teams channel",
                  on: true
                },
                {
                  label: "ED quality council minutes",
                  kind: "SharePoint folder",
                  on: true
                },
                {
                  label: "Physician group chat",
                  kind: "Teams channel",
                  on: false
                }
              ],
              never: [
                "Private chats and direct messages",
                "Personal mail and personal drives"
              ]
            },
            {
              id: "workforce",
              name: "Workforce",
              icon: "calendar-clock",
              eg: "Staffing, overtime, sick time (for example, UKG or Workday)",
              status: "Pilot",
              how: "Weekly file export",
              scope: [
                {
                  label: "Shifts filled and overtime, totals by shift",
                  kind: "Report",
                  on: true
                },
                {
                  label: "Agency and sick calls, totals by week",
                  kind: "Report",
                  on: true
                }
              ],
              never: [
                "Individual pay, health or leave details"
              ]
            },
            {
              id: "feedback",
              name: "Feedback",
              icon: "message-circle",
              eg: "Patient concerns, patient experience surveys, staff surveys",
              status: "Pilot",
              how: "Monthly file export",
              scope: [
                {
                  label: "Patient concerns for the ED",
                  kind: "Report",
                  on: true
                },
                {
                  label: "Patient experience survey, ED results",
                  kind: "Survey",
                  on: true
                },
                {
                  label: "Staff engagement survey, unit results",
                  kind: "Survey",
                  on: false
                }
              ],
              never: [
                "Answers that can identify a patient or staff member"
              ]
            },
            {
              id: "standards",
              name: "Standards",
              icon: "book-open",
              eg: "Accreditation Canada, CTAS, your policies",
              status: "Pilot",
              how: "Uploaded and referenced by clause",
              scope: [
                {
                  label: "CTAS reassessment intervals",
                  kind: "Guideline",
                  on: true
                }
              ]
            },
            {
              id: "docs",
              name: "Documents and knowledge",
              icon: "folder-open",
              eg: "SharePoint or the policy library",
              status: "Planned",
              how: "Live connection, after the pilot",
              scope: [
                {
                  label: "Local policies and procedures",
                  kind: "Library",
                  on: true
                },
                {
                  label: "ED quality council folder",
                  kind: "Folder",
                  on: true
                }
              ]
            },
            {
              id: "ops",
              name: "Operations",
              icon: "gauge",
              eg: "ED tracking board, wait times dashboards",
              status: "Planned",
              how: "Hourly file export",
              scope: [
                {
                  label: "Tracking board extract: arrival, triage and reassessment times",
                  kind: "Report",
                  on: true
                }
              ]
            },
            {
              id: "tickets",
              name: "Tickets and requests",
              icon: "ticket",
              eg: "ServiceNow: equipment and IT requests",
              status: "Later",
              how: "Live connection",
              scope: [
                {
                  label: "Biomedical equipment requests for the ED",
                  kind: "Queue",
                  on: true
                }
              ]
            },
            {
              id: "charts",
              name: "Patient charts",
              icon: "file-lock",
              eg: "Connect Care or Epic",
              status: "Later",
              how: "Last, after the rest has a track record",
              scope: [
                {
                  label: "No chart notes in the pilot",
                  kind: "Not connected",
                  on: false
                }
              ],
              never: [
                "Chart notes and clinical documentation"
              ]
            }
          ],
          note: "End users never handle connections. Each source is reviewed for privacy before it is switched on, pilots start with file exports, and no chart notes are read."
        },
        s3: {
          title: "Scope to your program",
          sub: "You see your department's records. Nothing else.",
          inScope: ["Lakeview emergency department", "Waiting room and triage", "Acute, intermediate and fast-track zones"],
          outScope: ["Inpatient units", "Other sites", "Individual staff performance"],
          note: "Scope is enforced as a permission on every screen, search and export."
        },
        s4: {
          title: "Your program profile",
          sub: "Drafted from 3,860 records. Confirm or correct before going further.",
          groups: [
            { label: "Zones", items: ["Triage and waiting room", "Acute", "Intermediate", "Fast track", "Resuscitation"] },
            { label: "Roles", items: ["Patient care manager", "Charge nurse", "Triage nurse", "Emergency physician", "Unit clerk"] },
            { label: "Common report types", items: ["Delayed reassessment", "Left without being seen", "Medication", "Falls", "Violence and aggression"] },
            { label: "Local terms", items: ["\"Re-triage\" means a repeat assessment in the waiting room", "\"Pod B\" means the intermediate zone"] }
          ]
        },
        s5: {
          title: "Standards to measure against",
          sub: "Referenced by clause. Licensed text stays with your organization.",
          items: [
            { name: "Canadian Triage and Acuity Scale (CTAS)", ref: "Reassessment intervals by level", why: "Matches 148 reassessment reports", state: "Confirmed" },
            { name: "Your waiting room reassessment policy", ref: "Section 4, Frequency", why: "Local policy, uploaded", state: "Confirmed" },
            { name: "Accreditation Canada standards", ref: "Licensed copy needed", why: "Patient flow and safety practices", state: "Upload your copy" }
          ]
        },
        s6: {
          title: "Set your baseline",
          sub: "Themes from the last 12 months. Tell Threadline what each one means to you.",
          themes: [
            { name: "Delayed reassessment of patients waiting after triage", noun: "reports", src: "Safety reports", desc: "Waiting patients past their CTAS reassessment interval, mostly 1700 to 2300.", count: 148, span: "Nov to Oct", trend: [11, 12, 12, 11, 13, 12, 12, 11, 13, 12, 12, 17], pick: "dig" },
            { name: "Left without being seen, evenings", noun: "patients", src: "ED tracking board", desc: "Patients leaving before physician assessment; steady with evening volumes.", count: 412, span: "Nov to Oct", trend: [33, 35, 34, 36, 34, 33, 35, 34, 36, 35, 34, 33], pick: "normal" },
            { name: "Medication reconciliation gaps at admission", noun: "reports", src: "Safety reports", desc: "Home medications not reconciled before admission from the ED; slowly rising.", count: 87, span: "Dec to Oct", trend: [6, 7, 7, 8, 8, 9, 8, 9, 9, 8, 8], pick: "monitor" },
            { name: "Stretcher shortages", noun: "reports", src: "Safety reports", desc: "Short supply during a summer equipment change; none since August.", count: 23, span: "Jul to Aug", trend: [11, 12], pick: "not" }
          ]
        },
        s7: {
          title: "Today in Lakeview ED",
          sub: "For primary reviewers: you and the clinical nurse educator.",
          stats: [
            { label: "New", value: 1 },
            { label: "Getting worse", value: 1 },
            { label: "Watching", value: 5 }
          ],
          items: [
            { kind: "new", name: "Falls in fast track after 2300", meta: "6 reports in 10 days", unit: "reports", trend: [0, 0, 0, 0, 0, 0, 2, 4], note: "All between 2300 and 0300; 4 involve patients waiting for transport." },
            { kind: "worse", name: "Delayed reassessment after triage", meta: "Up 45% on baseline, 4 weeks running", unit: "reports", trend: [3, 3, 4, 4, 5, 4, 5, 4], note: "21 of 29 reports fall between 1700 and 2300." },
            { kind: "watch", tone: "normal", name: "Left without being seen, evenings", meta: "Steady", unit: "patients", trend: [8, 9, 8, 8, 9, 8, 8, 9], note: "Within the usual range set at baseline. From the tracking board." },
            { kind: "watch", tone: "monitor", name: "Medication reconciliation gaps", meta: "Weekly summary; no change", unit: "reports", trend: [2, 2, 2, 1, 2, 2, 2, 2], note: "Monitored closely at your request; no change this week." }
          ]
        },
        s8: {
          title: "Delayed reassessment of patients waiting after triage",
          what: "Between Oct 1 and Nov 20, 29 safety reports describe patients in the waiting room not reassessed within their CTAS interval. 21 were between 1700 and 2300.",
          real: [
            { text: "29 reports in 7 weeks against a baseline of about 12 a month.", origin: "Checked by code", refs: ["R-1", "R-3"] },
            { text: "Tracking board times show 42% of CTAS 3 reassessments past interval on evenings, 18% on days.", origin: "Checked by code", refs: ["R-2"] },
            { text: "2 reports describe a patient whose condition changed while waiting.", origin: "From the records", refs: ["R-3"] }
          ],
          why: [
            { text: "On evenings, the triage nurse is also covering intake, so repeat checks wait.", origin: "Threadline's draft", refs: ["R-1", "R-5"] },
            { text: "The reassessment policy names who should do it, but the evening staffing pattern changed in September.", origin: "From the records", refs: ["R-4", "R-5"] }
          ],
          could: [
            "Dedicated reassessment nurse 1700 to 2300",
            "Tracking board timer prompt for each CTAS level",
            "Reassessment rounds every 30 minutes for CTAS 3 to 5, owned by the charge nurse"
          ],
          reviewers: [
            { name: "You", role: "Patient care manager, primary" },
            { name: "M. Haddad", role: "Clinical nurse educator, primary" }
          ],
          addCandidate: { name: "S. Fournier", role: "Evening charge nurse" },
          records: [
            { id: "R-1", src: "Safety report", when: "Nov 4, 2140", text: "CTAS 3 patient in the waiting room not reassessed for 74 minutes. Triage nurse was covering ambulance intake." },
            { id: "R-2", src: "Tracking board extract", when: "Oct 1 to Nov 20", text: "CTAS 3 reassessments past interval: evenings 42%, days 18%." },
            { id: "R-3", src: "Safety report", when: "Nov 12, 1915", text: "Pain score rose from 4 to 8 while waiting. Reassessment was overdue." },
            { id: "R-4", src: "Reassessment policy, section 4", when: "Current version", text: "Waiting patients are reassessed at the interval for their CTAS level by the assigned triage nurse." },
            { id: "R-5", src: "Staffing note", when: "Sep 8", text: "Evening triage coverage reduced to one nurse after 1900." }
          ]
        },
        s9: {
          title: "What S. Fournier sees",
          card: {
            headline: "Delayed reassessment after triage",
            ask: "Your manager would like your view on evening reassessments in the waiting room.",
            points: [
              "Most delays are CTAS 3 patients between 1700 and 2300.",
              "Triage is often covering intake at the same time."
            ]
          },
          context: "Since September we have one triage nurse after 1900. When the ambulance bay is busy, repeat checks get pushed."
        },
        s10: {
          title: "What could be done",
          sub: "Grounded in your policy, CTAS, and the records.",
          options: [
            { name: "Reassessment rounds every 30 minutes, owned by the charge nurse", detail: "A named nurse rounds on CTAS 3 to 5 patients in the waiting room; CTAS 2 keeps its 15-minute checks.", source: "Your reassessment policy, section 4", effort: "Low", pick: true },
            { name: "Tracking board timer prompt", detail: "Board shows who is due for reassessment, by CTAS level.", source: "CTAS reassessment intervals, by reference", effort: "Medium" },
            { name: "Dedicated reassessment nurse 1700 to 2300", detail: "Adds a role during the peak window.", source: "Pattern in 21 of 29 reports", effort: "Higher" }
          ]
        },
        s11: {
          title: "Plan: reassessment rounds",
          method: "PDSA cycle 1",
          fields: {
            aim: "Raise on-time reassessments in the waiting room from 58% to 80% by February 28.",
            change: "The charge nurse names a nurse to run reassessment rounds every 30 minutes for CTAS 3 to 5 patients in the waiting room. CTAS 2 patients keep their 15-minute checks.",
            test: "Waiting room, evening shift (1700 to 2300), for 2 weeks.",
            prediction: "On-time reassessments rise to about 70% in the first 2 weeks."
          },
          measures: [
            { name: "Reassessments on time (%)", type: "Outcome", source: "feed" },
            { name: "Rounds completed each evening", type: "Process", source: "hand" },
            { name: "Time from triage to first physician assessment", type: "Balancing", source: "feed" }
          ],
          owner: "You",
          supports: "S. Fournier, evening charge nurse",
          start: "Dec 2",
          review: "Dec 16"
        },
        s12: {
          title: "Calibration",
          field: "Test",
          from: "Waiting room, evening shift (1700 to 2300), for 2 weeks.",
          to: "Whole department, all shifts, for 2 weeks.",
          note: "Testing the whole department at once makes the result harder to read.",
          reason: "21 of 29 reports, and most late reassessments, fall in the evening window. Days already run at 82% on time, so mixing them in would hide whether the change worked where it is needed.",
          suggestion: "Keep the evening test, or test department-wide for 4 weeks."
        },
        s13: {
          title: "During the test",
          sub: "Dec 2 to Dec 16. Logged by supporting reviewers.",
          logs: [
            { who: "S. Fournier", when: "Dec 4", text: "Rounds took about 8 minutes. Patients noticed and said so." },
            { who: "S. Fournier", when: "Dec 9", text: "Two evenings we were short a nurse; rounds slipped to every 45 minutes." },
            { who: "M. Haddad", when: "Dec 12", text: "Staff asked for a visual cue on the board for who is due next." }
          ]
        },
        s14: {
          title: "Cycle 1 results",
          measure: "Reassessments on time (%)",
          better: "higher",
          aim: 80,
          baseline: [58, 61, 55, 60, 57, 58],
          test: [66, 64],
          result: "Up from a median of 58% to 65%. Better, but not yet at the aim of 80%.",
          flags: [
            "Only 2 weeks of test data. Read with care.",
            "Two evenings were short-staffed (from observations). A possible confounder."
          ],
          balance: "Time from triage to first physician assessment: no change.",
          adapt: "Add the tracking board timer prompt alongside the rounds."
        },
        s15: {
          title: "Cycle 2 results",
          test2: [74, 79, 82, 81],
          result: "Median of 80% over 4 weeks. Meets the aim.",
          flags: ["Rounds completed on 26 of 28 evenings."],
          adopted: "Adopted. The Thread moves to Watching; Threadline will flag it if on-time reassessments drop again."
        },
        s16: {
          title: "Thread record",
          entries: [
            { when: "Nov 21", who: "Threadline", what: "Flagged: delayed reassessments up 45% on baseline" },
            { when: "Nov 22", who: "You", what: "Reviewed; confirmed it is real" },
            { when: "Nov 22", who: "You", what: "Added S. Fournier as supporting reviewer" },
            { when: "Nov 23", who: "S. Fournier", what: "Added context on evening staffing" },
            { when: "Nov 25", who: "You", what: "Chose: reassessment rounds" },
            { when: "Nov 26", who: "You", what: "Approved plan, cycle 1 (kept the evening test after calibration)" },
            { when: "Dec 12", who: "M. Haddad", what: "Logged an observation during the test" },
            { when: "Dec 16", who: "You", what: "Cycle 1 studied; adapted with board timer" },
            { when: "Jan 13", who: "You", what: "Cycle 2 studied; adopted" },
            { when: "Jan 13", who: "Threadline", what: "Moved to Watching" }
          ]
        },
        s17: {
          title: "Shareable report",
          to: "ED quality council",
          summary: "On-time waiting room reassessments rose from a median of 58% to 80% on evenings after introducing charge-nurse-owned rounds with a tracking board prompt. Adopted on January 13.",
          sections: ["What happened", "Evidence and checks", "Decision and plan", "Cycle 1 and 2 results", "Who did what, and when"]
        }
      }
    },

    /* ------------------------------------------------------------- ENERGY */
    energy: {
      label: "Energy",
      program: "Field operations, North Ridge facility",
      thread: "Permit-to-work closeouts missed at shift change",
      you: "Operations superintendent",
      screens: {
        s1: {
          title: "From noticing to a change that sticks",
          sub: "How a field operation sets up Threadline, and how one pattern becomes a tested, adopted change."
        },
        s2: {
          title: "Connect your sources",
          sub: "Read-only and scoped to your facility. Set up with your build team or IT, after a privacy review.",
          plan: "Rollout plan for North Ridge facility",
          groups: [
            {
              id: "incidents",
              name: "Incident and safety reports",
              icon: "triangle-alert",
              eg: "HSE incident system (for example, Intelex, Cority or Enablon)",
              status: "Pilot",
              how: "Daily file export",
              scope: [
                {
                  label: "North Ridge: incidents and near misses",
                  kind: "Report filter",
                  on: true
                },
                {
                  label: "Other facilities",
                  kind: "Report filter",
                  on: false
                }
              ],
              never: [
                "Personnel and disciplinary files"
              ]
            },
            {
              id: "collab",
              name: "Collaboration",
              icon: "messages-square",
              eg: "Microsoft 365 or Google Workspace, Slack",
              status: "Pilot",
              how: "Channels and folders you pick",
              scope: [
                {
                  label: "Shift handover notes",
                  kind: "OneNote notebook",
                  on: true
                },
                {
                  label: "Field operations",
                  kind: "Teams channel",
                  on: true
                },
                {
                  label: "Contractor coordination",
                  kind: "Slack channel",
                  on: false
                }
              ],
              never: [
                "Private chats and direct messages",
                "Personal mail and personal drives"
              ]
            },
            {
              id: "workforce",
              name: "Workforce",
              icon: "calendar-clock",
              eg: "Rotations, overtime, fatigue hours",
              status: "Pilot",
              how: "Weekly file export",
              scope: [
                {
                  label: "Rotation and overtime, totals by crew",
                  kind: "Report",
                  on: true
                }
              ],
              never: [
                "Individual pay, health or leave details"
              ]
            },
            {
              id: "feedback",
              name: "Feedback",
              icon: "message-circle",
              eg: "Field observation cards, staff and contractor surveys",
              status: "Pilot",
              how: "Daily file export",
              scope: [
                {
                  label: "Field observation cards",
                  kind: "Report",
                  on: true
                },
                {
                  label: "Contractor feedback survey",
                  kind: "Survey",
                  on: false
                }
              ],
              never: [
                "Answers that can identify a person"
              ]
            },
            {
              id: "standards",
              name: "Standards",
              icon: "book-open",
              eg: "CSA, the AER, your site procedures",
              status: "Pilot",
              how: "Uploaded and referenced by clause",
              scope: [
                {
                  label: "Permit-to-work procedure",
                  kind: "Document",
                  on: true
                }
              ]
            },
            {
              id: "docs",
              name: "Documents and knowledge",
              icon: "folder-open",
              eg: "Site procedures library, SharePoint",
              status: "Planned",
              how: "Live connection, after the pilot",
              scope: [
                {
                  label: "Site procedures library",
                  kind: "Library",
                  on: true
                }
              ]
            },
            {
              id: "ops",
              name: "Operations",
              icon: "gauge",
              eg: "Permit-to-work log, SAP or Maximo maintenance",
              status: "Planned",
              how: "Daily file export",
              scope: [
                {
                  label: "Permit-to-work log",
                  kind: "Report",
                  on: true
                },
                {
                  label: "Maintenance work orders",
                  kind: "Report",
                  on: true
                }
              ]
            },
            {
              id: "tickets",
              name: "Tickets and requests",
              icon: "ticket",
              eg: "ServiceNow or Jira",
              status: "Later",
              how: "Live connection",
              scope: [
                {
                  label: "Facilities and IT requests",
                  kind: "Queue",
                  on: true
                }
              ]
            }
          ],
          note: "End users never handle connections. Each source is reviewed for privacy before it is switched on, and pilots start with file exports."
        },
        s3: {
          title: "Scope to your program",
          sub: "You see your facility's records. Nothing else.",
          inScope: ["North Ridge facility", "Field operations", "Rotating day and night crews"],
          outScope: ["Other facilities", "Contractor company records", "Individual discipline files"],
          note: "Scope is enforced as a permission on every screen, search and export."
        },
        s4: {
          title: "Your program profile",
          sub: "Drafted from 2,310 records. Confirm or correct before going further.",
          groups: [
            { label: "Areas", items: ["Compressor station", "Well pads", "Tank farm", "Control room"] },
            { label: "Roles", items: ["Operations superintendent", "Shift supervisor", "Permit issuer", "Field operator", "Contractor lead"] },
            { label: "Common report types", items: ["Permit closeout", "Isolation", "Near-miss", "Equipment"] },
            { label: "Local terms", items: ["\"Swing\" means the crew rotation change", "\"Walkdown\" means the shift-start permit review"] }
          ]
        },
        s5: {
          title: "Standards to measure against",
          sub: "Referenced by clause. Licensed text stays with your organization.",
          items: [
            { name: "Your permit-to-work procedure", ref: "Section 7, Closeout and handover", why: "Matches 135 permit reports", state: "Confirmed" },
            { name: "Alberta OHS Code", ref: "By reference", why: "Hazard control at work sites", state: "Confirmed" }
          ],
          compare: {
            title: "Three management system standards cover the same ground",
            note: "Pick the one your site works to. Threadline measures against your choice, using your licensed copy.",
            shared: [
              "A management system built on plan, do, check, act",
              "Leadership commitment and worker participation",
              "Hazard identification and risk controls",
              "Incident investigation and corrective action",
              "Regular management review"
            ],
            options: [
              { name: "CSA Z45001", tag: "National Standard of Canada", differs: "ISO 45001 adopted with Canadian changes, including Canadian OHS terms and the risk process." },
              { name: "ISO 45001", tag: "International", differs: "Same structure as ISO 9001 and 14001, so it fits sites with an international parent or several certified systems." },
              { name: "CSA Z1000", tag: "Earlier Canadian standard", differs: "Still sold, but CSA planned to propose its withdrawal in favour of Z45001." }
            ],
            pick: 0
          }
        },
        s6: {
          title: "Set your baseline",
          sub: "Themes from the last 12 months. Tell Threadline what each one means to you.",
          themes: [
            { name: "Permit-to-work closeouts missed at shift change", noun: "reports", src: "HSE reports", desc: "Permits left open across a crew change, mostly at the night to day swing.", count: 135, span: "Nov to Oct", trend: [10, 11, 11, 10, 12, 11, 11, 10, 12, 11, 11, 15], pick: "dig" },
            { name: "Minor equipment faults at the compressor station", noun: "faults", src: "Maintenance log", desc: "Small faults logged and fixed within the shift; steady all year.", count: 205, span: "Nov to Oct", trend: [17, 18, 16, 17, 18, 17, 16, 17, 18, 17, 17, 17], pick: "normal" },
            { name: "Isolation points not tagged on well pads", noun: "reports", src: "Field observation cards", desc: "Untagged isolation points found on walkdowns; slowly rising.", count: 44, span: "Feb to Oct", trend: [3, 4, 4, 5, 5, 6, 5, 6, 6], pick: "monitor" },
            { name: "Vehicle access delays at the main gate", noun: "reports", src: "HSE reports", desc: "Access delays during the gate upgrade; none since March.", count: 9, span: "Feb to Mar", trend: [4, 5], pick: "not" }
          ]
        },
        s7: {
          title: "Today at North Ridge",
          sub: "For primary reviewers: you and the HSE advisor.",
          stats: [
            { label: "New", value: 1 },
            { label: "Getting worse", value: 1 },
            { label: "Watching", value: 3 }
          ],
          items: [
            { kind: "new", name: "Gas detector bump tests overdue", meta: "8 reports in 12 days", unit: "reports", trend: [0, 0, 0, 0, 0, 0, 3, 5], note: "All from the tank farm crew since the calibration station moved." },
            { kind: "worse", name: "Permit closeouts missed at shift change", meta: "Up 30% on baseline, 3 weeks running", unit: "reports", trend: [2, 3, 3, 4, 3, 4, 3, 4], note: "17 of 24 reports are at the night to day swing." },
            { kind: "watch", tone: "normal", name: "Compressor station faults", meta: "Steady", unit: "faults", trend: [4, 4, 5, 4, 4, 4, 5, 4], note: "Within the usual range set at baseline." },
            { kind: "watch", tone: "monitor", name: "Isolation tagging", meta: "Weekly summary; no change", unit: "reports", trend: [1, 2, 1, 1, 2, 1, 2, 1], note: "Monitored closely at your request; no change this week." }
          ]
        },
        s8: {
          title: "Permit-to-work closeouts missed at shift change",
          what: "Between Oct 1 and Nov 20, 24 reports describe permits left open across a crew change. 17 were at the night to day swing.",
          real: [
            { text: "24 reports in 7 weeks against a baseline of about 11 a month.", origin: "Checked by code", refs: ["R-1", "R-3"] },
            { text: "The permit log shows 31 permits open past shift end in the same period.", origin: "Checked by code", refs: ["R-2"] },
            { text: "3 reports describe work restarting on a permit that should have been closed.", origin: "From the records", refs: ["R-3"] }
          ],
          why: [
            { text: "Night crews finish during the busiest part of the swing, so closeout is rushed.", origin: "Threadline's draft", refs: ["R-1"] },
            { text: "The procedure assigns closeout to the issuer, but issuers changed to a rotating roster in August.", origin: "From the records", refs: ["R-4", "R-5"] }
          ],
          could: [
            "Closeout as a fixed item in the swing handover",
            "Permit log alert 30 minutes before shift end",
            "A named closeout owner per crew"
          ],
          reviewers: [
            { name: "You", role: "Operations superintendent, primary" },
            { name: "J. Nakamura", role: "HSE advisor, primary" }
          ],
          addCandidate: { name: "D. Reyes", role: "Night shift supervisor" },
          records: [
            { id: "R-1", src: "HSE report", when: "Nov 3, 0610", text: "Hot work permit still open at day crew start. The job was completed overnight." },
            { id: "R-2", src: "Permit log extract", when: "Oct 1 to Nov 20", text: "31 permits open past shift end." },
            { id: "R-3", src: "HSE report", when: "Nov 15, 0625", text: "Day crew resumed work under a permit the night crew believed was closed." },
            { id: "R-4", src: "Permit procedure, section 7", when: "Current version", text: "The issuer closes or formally hands over each permit before shift end." },
            { id: "R-5", src: "Roster change", when: "Aug 12", text: "Permit issuers moved to a rotating roster." }
          ]
        },
        s9: {
          title: "What D. Reyes sees",
          card: {
            headline: "Permit closeouts missed at shift change",
            ask: "Your superintendent would like your view on night to day permit closeouts.",
            points: [
              "Most open permits are at the night to day swing.",
              "Issuers have rotated since August."
            ]
          },
          context: "Closeout gets left to whoever is around at 0600. Day crew often doesn't know which permits are still live."
        },
        s10: {
          title: "What could be done",
          sub: "Grounded in your procedure and the records.",
          options: [
            { name: "Closeout as a fixed swing handover item", detail: "Every open permit is reviewed and closed or handed over at the swing.", source: "Your permit procedure, section 7", effort: "Low", pick: true },
            { name: "Permit log alert before shift end", detail: "Log flags permits still open 30 minutes before the swing.", source: "Pattern in 31 open permits", effort: "Medium" },
            { name: "Named closeout owner per crew", detail: "One person per crew owns closeout.", source: "From the records: rotating issuers", effort: "Medium" }
          ]
        },
        s11: {
          title: "Plan: closeout at the swing",
          method: "PDSA cycle 1",
          fields: {
            aim: "Close or formally hand over 95% of permits at the swing by March 15.",
            change: "Open permits become a fixed item in the swing handover, reviewed one by one.",
            test: "Night to day swing, compressor station crew, for 3 weeks.",
            prediction: "Permits open past shift end fall by half."
          },
          measures: [
            { name: "Permits closed or handed over at the swing (%)", type: "Outcome", source: "feed" },
            { name: "Handovers with the permit item completed", type: "Process", source: "hand" },
            { name: "Handover length (minutes)", type: "Balancing", source: "hand" }
          ],
          owner: "You",
          supports: "D. Reyes, night shift supervisor",
          start: "Dec 2",
          review: "Dec 23"
        },
        s12: {
          title: "Calibration",
          field: "Test",
          from: "Night to day swing, compressor station crew, for 3 weeks.",
          to: "Every swing, all crews, for 3 weeks.",
          note: "Testing every crew at once makes the result harder to read.",
          reason: "17 of 24 reports are at the night to day swing. Crews also rotate every 2 weeks, so a 3-week test across all crews would mix people before and after the change.",
          suggestion: "Keep the single-crew test, or plan 6 weeks to cover a full rotation."
        }
      }
    }
  }
};
