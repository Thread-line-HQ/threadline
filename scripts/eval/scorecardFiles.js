// scorecardFiles.js — reads saved scorecard folders (docs/eval/<date>/). Read only: nothing here
// writes to a scorecard folder. Used by history.js and replay.js.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/** "2026-11-04-3" sorts after "2026-11-04" and before "2026-11-05". */
function folderKey(name) {
  const m = /^(\d{4}-\d{2}-\d{2})(?:-(\d+))?$/.exec(name);
  return m ? [m[1], Number(m[2] ?? 1)] : [name, 0];
}
export function compareFolders(a, b) {
  const [da, na] = folderKey(a);
  const [db, nb] = folderKey(b);
  return da < db ? -1 : da > db ? 1 : na - nb;
}

/** Names of the scorecard folders in evalDir (those holding a settings.json), oldest first. */
export function listScorecardFolders(evalDir) {
  return readdirSync(evalDir)
    .filter((name) => statSync(join(evalDir, name)).isDirectory() && existsSync(join(evalDir, name, "settings.json")))
    .sort(compareFolders);
}

const readIfThere = (path) => (existsSync(path) ? readFileSync(path, "utf8") : null);

/**
 * One scorecard folder: its settings, scorecard.md and NOTE.md text (null when absent), and its
 * run files in a fixed order (pack, then run number).
 */
export function readScorecardFolder(dir) {
  const folder = dir.replace(/[\\/]+$/, "").split(/[\\/]/).at(-1);
  const runsDir = join(dir, "runs");
  const runs = existsSync(runsDir)
    ? readdirSync(runsDir).filter((f) => f.endsWith(".json")).map((file) => ({ file, ...JSON.parse(readFileSync(join(runsDir, file), "utf8")) }))
    : [];
  runs.sort((a, b) => (a.pack < b.pack ? -1 : a.pack > b.pack ? 1 : a.run - b.run));
  return {
    folder,
    dir,
    settings: JSON.parse(readFileSync(join(dir, "settings.json"), "utf8")),
    scorecard: readIfThere(join(dir, "scorecard.md")),
    note: readIfThere(join(dir, "NOTE.md")),
    runs,
  };
}

/**
 * Every saved stage of a folder, one entry each: the run file, the stage, and the run entry the
 * stage added to the Thread (null when the stage stopped with an error, since no entry is saved then).
 */
export function stageRecords(card) {
  return card.runs.flatMap((run) => {
    const thread = run.threads?.[0] ?? null;
    let saved = 0;
    return run.stages.map((stage, index) => ({
      folder: card.folder,
      file: run.file,
      pack: run.pack,
      run: run.run,
      index,
      stage,
      thread,
      threadRun: stage.error ? null : thread?.runs?.[saved++] ?? null,
    }));
  });
}
