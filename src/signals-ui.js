// signals-ui.js — the Signals mode screen (system signals / operational patterns).
//
// Layout: a toolbar (role, Check now, Digest, alert volume), the Thread list on the left,
// and the selected Thread on the right: a header (what it is, and what this role can do),
// then tabs: Summary · Evidence · Map · Options · Detail
// (docs/specs/2026-11-12-signals-redesign.md). Numbers, charts and dates come from
// signalsData.js and signalsFormat.js, worked out by code from the records.
//
// Guardrails in the interface:
//  • Every button records the ROLE that pressed it (never a name). Roles are set up per
//    customer (roles.js); what a role may do follows its permission kind, never its name.
//  • Buttons are only active in the statuses and roles the spec allows; otherwise they're
//    greyed out with a line saying why. The status rules themselves live in threads.js.
//  • Model text is always shown as plain text (textContent), never as HTML.
//
// This file is only the entry. The screen itself is in the signals-*.js files beside it
// (docs/specs/2026-11-29-architecture-tidy.md lists what is where):
//  • signals-setup.js starts the screen up, signals-page.js draws the page, signals-nav.js moves around it
//  • signals-view-overview.js, signals-view-activity.js and signals-view-help.js are the other views
//  • signals-thread.js is the Thread page's frame; signals-step-*.js are its steps, signals-corrections.js its Edit mode
//  • signals-tour.js, signals-tips.js and signals-checking.js are the tour, the "i" tips and the checking steps
//  • signals-trace.js is the link with Trace; signals-state.js is what the screen remembers
// Everything the rest of the app uses from the Signals screen is exported from here.

export { initSignals, checkNow as checkSignalsNow } from "./signals-setup.js";
export { renderSignals, updateBadge } from "./signals-page.js";
export { showSignalThread } from "./signals-thread.js";
export { setTraces, relatedThreads, signalsRole, addTraceFinding, threadsWatching } from "./signals-trace.js";
import "./signals-tour.js"; // its resize and scroll listeners must be in place once the screen loads
