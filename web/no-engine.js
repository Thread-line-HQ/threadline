// Stands in for src/monitor.js in the web build (see vite.config.js), so the engine (the model,
// the prompts, the schemas and the checks that run on model output) is never bundled into it.
// "Check now" finds nothing to do, exactly as the engine does when the incoming folder is empty.
export async function checkForSignals() {
  return { files: [], created: [], updated: [], errors: [] };
}
export function startMonitorTimer() {
  return () => {};
}
