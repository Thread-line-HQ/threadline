// app.js — the interface: the thread, sidebar, Sources panel, modes and message box.
//
// This file never talks to the AI directly. It builds the conversation and
// hands it to getModelResponse() in model.js.
//
// Sections, in order: state · starting up · sending · citations · formatted replies ·
// the thread · Focus notes · Sources panel · Review viewer · lines & hovering ·
// drag to link · document pop-up · composer · model picker · header & modes ·
// sidebar · renaming · deleting · drawing everything · helpers.
//
// The parts now live in src/chat/, one file per part (docs/specs/2026-11-29-architecture-tidy.md).
// This file loads them all, so each one's listeners are in place, and then starts the screen.

import { start } from "./chat/start.js";
import { showError } from "./chat/thread.js";
// these parts run code as they load (listeners), so each is imported here
import "./chat/reply-format.js";
import "./chat/layout.js";
import "./chat/hover-lines.js";
import "./chat/drag-link.js";
import "./chat/viewer.js";
import "./chat/composer.js";
import "./chat/model-picker.js";
import "./chat/header.js";
import "./chat/sidebar.js";
import "./chat/gaps.js";
import "./chat/rules.js";
import "./chat/select.js";

start().catch((err) => showError(`Couldn't start: ${err.message}`));
