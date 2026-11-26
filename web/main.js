// Entry point of the web build (index.html here). It shows the real Signals screens from src/
// with saved sample results: vite.config.js swaps src/storage.js for sample-storage.js,
// src/monitor.js for no-engine.js, src/verify.js for the quote check's answers
// (quote-answers.js) and src/names.js for no-names-check.js, and fails the build if any engine
// file is pulled in.
//   ?theme=dark or ?theme=light, ?role=Manager or ?role=Front-line lead, ?roles=healthcare
import "../src/styles.css";
import "./sample.css";
import appPage from "../src/index.html?raw";
import domainRules from "../data/domain_rules.json";

const params = new URLSearchParams(location.search);
if (params.get("theme")) document.documentElement.dataset.theme = params.get("theme");
if (params.get("role")) localStorage.setItem("signalsRole", params.get("role"));
// Loaded only now, so the Signals screen reads the role ?role= just saved (a static import
// would run it first, and the role would only apply after a reload).
const { initSignals, renderSignals } = await import("../src/signals-ui.js");

// Take the Signals part of the app's own page, so the web build can't drift from it.
const page = new DOMParser().parseFromString(appPage, "text/html");
document.body.append(page.getElementById("signals"), page.getElementById("roles-dialog"));

// Say plainly that this is sample data (sample.css also hides what needs the Mac app).
document.body.dataset.sampleData = "";
const pill = Object.assign(document.createElement("span"), { className: "pill sample-data-pill", textContent: "Sample data" });
document.querySelector("#signals .signals-heading h1").append(pill);
const note = Object.assign(document.createElement("p"), {
  className: "sample-data-note",
  textContent: "Sample data: saved results from synthetic test runs, with no model behind them. " +
    "Changes you make here aren't saved. Checking for new signals needs the Threadline Mac app.",
});
note.setAttribute("role", "note");
document.querySelector("#signals .signals-toolbar").after(note);

await initSignals({ domainRules: structuredClone(domainRules), showToast: (m) => console.log("toast:", m), discuss: null });
renderSignals();
