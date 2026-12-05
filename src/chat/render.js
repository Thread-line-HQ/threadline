// render.js — Drawing everything: one call that redraws every part of the chat screen.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import { renderSignals, updateBadge as updateSignalsBadge } from "../signals-ui.js";
import { chatState } from "./state.js";
import { renderComposer } from "./composer.js";
import { renderGapHint } from "./gaps.js";
import { renderHeader } from "./header.js";
import { scheduleLines } from "./hover-lines.js";
import { renderReview } from "./review.js";
import { renderSidebar } from "./sidebar.js";
import { renderSources } from "./sources.js";
import { renderThread } from "./thread.js";
import { renderUsage } from "./usage.js";

// ---------- Drawing everything ----------
export function render({ keepScroll = false } = {}) {
  renderSidebar();
  renderHeader();
  updateSignalsBadge();
  renderThread({ keepScroll });
  renderSources();
  renderUsage();
  renderReview();
  renderComposer();
  renderGapHint();
  if (chatState.place === "signals") renderSignals();
  scheduleLines();
}
