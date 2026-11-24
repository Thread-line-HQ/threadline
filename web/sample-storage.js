// Stands in for src/storage.js in the web build (see vite.config.js). The web build never
// includes the engine: Threads come from saved scorecard runs (docs/eval) and records from the
// synthetic benchmark packs, all bundled in at build time. Changes made in the browser live
// only in the page: nothing is saved anywhere.
import { parseRecordFile } from "../src/records.js";
import { mergeRoleSetups } from "../src/roles.js";
import healthcareRun from "../docs/eval/2026-11-10/runs/healthcare-1.json";
import energyRun from "../docs/eval/2026-11-09-2/runs/energy-1.json";
import shippedRoles from "../data/roles.json"; // the build drops any passcode (vite.config.js)

const RUNS = [healthcareRun, energyRun];
// Record files by name, as text (file name → contents).
const RECORD_FILES = Object.fromEntries(
  Object.entries(
    import.meta.glob(
      [
        "../data/benchmarks/healthcare/EHR_Flow_2026-09-20.csv",
        "../data/benchmarks/healthcare/Complaint_4471.json",
        "../data/benchmarks/healthcare/RLDatix_Report_99102.json",
        "../data/benchmarks/healthcare/Policy_CTAS_Escalation.json",
        "../data/eval/decoys/healthcare/HC_Eval_Extra_2026-09-20.json",
        "../data/test_incoming/EHR_Flow_2026-09-22.csv",
        "../data/benchmarks/energy/Plant_Permits_2026-09-20.csv",
        "../data/benchmarks/energy/EHS_NearMiss_2026-09-20.json",
        "../data/benchmarks/energy/Policy_LOTO_Verification.json",
        "../data/eval/decoys/energy/EN_Eval_Extra_2026-09-20.json",
      ],
      { query: "?raw", import: "default", eager: true },
    ),
  ).map(([path, text]) => [path.split("/").pop(), text]),
);

let threads = null;
export async function listSignalThreads() {
  if (!threads) {
    threads = [];
    for (const [i, run] of RUNS.entries()) {
      // Each scorecard run numbers its Threads from 1, so give each a different id here.
      for (const t of structuredClone(run.threads ?? [])) threads.push({ ...t, id: t.id.replace(/-\d+$/, `-${i + 1}`) });
    }
  }
  return threads;
}
export async function saveSignalThread(thread) {
  threads = (await listSignalThreads()).map((t) => (t.id === thread.id ? thread : t));
}
let state = {};
export const loadSignalsState = async () => state;
export const saveSignalsState = async (next) => { state = next; };
// Each saved Thread already carries the evidence items it used (run.steps.evidence).
export const loadEvidenceLibrary = async () => [];

let records = null;
export const monitorIO = {
  listIncoming: async () => [],
  readIncoming: async () => "",
  archiveIncoming: async () => {},
  async loadProcessedRecords() {
    if (!records) {
      records = [];
      for (const [name, text] of Object.entries(RECORD_FILES)) records.push(...parseRecordFile(name, text));
    }
    return records;
  },
  loadThreads: () => listSignalThreads(),
  saveThread: (thread) => saveSignalThread(thread),
};
export const readProcessedFile = async (name) => RECORD_FILES[name];
export const incomingFolderPath = async () => "(sample data: no incoming folder)";
export const copyPackagedToIncoming = async () => [];

// Roles: the shipped data/roles.json, plus whatever the Roles setup screen saves (in the page only).
// ?roles=healthcare tries a Healthcare list of its own ("Unit manager", "Charge nurse").
let savedRoles = null;
export async function loadRoleSetup() {
  const shipped = structuredClone(shippedRoles);
  if (new URLSearchParams(location.search).get("roles") === "healthcare") {
    shipped.domains = { Healthcare: [{ name: "Unit manager", permission: "manager" }, { name: "Charge nurse", permission: "front-line" }] };
  }
  return { raw: mergeRoleSetups(savedRoles, shipped), problems: [] };
}
export const saveRoleSetup = async (setup) => { savedRoles = structuredClone(setup); };
