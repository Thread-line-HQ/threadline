// export-thread.js — Export: saving a conversation as a Markdown file.
// Part of the chat screen, split out of app.js (docs/specs/2026-11-29-architecture-tidy.md).

import { documentsIn } from "../storage.js";
import { threadToMarkdown } from "../export.js";
import { chatState, docs } from "./state.js";
import { citationIndex } from "./citations.js";
import { modelLabel } from "./model-picker.js";
import { showError } from "./thread.js";
import { showToast } from "./toast.js";

// ---------- Export ----------
// Saves the thread as a Markdown file wherever you choose (the Save dialog gives
// the app permission to write just that one file).
export async function exportThread() {
  if (chatState.conversation.messages.length === 0) return showToast("Nothing to export yet");
  const safeName = chatState.conversation.title.replace(/[\/\\:*?"<>|]/g, "-").slice(0, 80) || "Threadline conversation";
  const path = await window.__TAURI__.dialog.save({
    title: "Export conversation",
    defaultPath: `${safeName}.md`,
    filters: [{ name: "Markdown", extensions: ["md"] }],
  });
  if (!path) return; // cancelled
  const markdown = threadToMarkdown({
    conversation: chatState.conversation,
    documents: documentsIn(chatState.conversation),
    passagesOf: (id) => docs[id]?.passages,
    numberOf: citationIndex().numberOf,
    modelLabel,
  });
  try {
    await window.__TAURI__.fs.writeTextFile(path, markdown);
    showToast(`Exported to ${path.split("/").pop()}`);
  } catch (err) {
    showError(`Couldn't export: ${err.message ?? err}`);
  }
}
