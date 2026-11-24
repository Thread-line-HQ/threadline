// Entry point of the web build (index.html here). It shows the real Signals screens from src/
// with saved sample results: vite.config.js swaps src/storage.js for sample-storage.js and
// src/monitor.js for no-engine.js, and fails the build if any engine file is pulled in.
//   ?theme=dark or ?theme=light, ?role=Manager or ?role=Front-line lead, ?roles=healthcare
import "../src/styles.css";
import appPage from "../src/index.html?raw";
import domainRules from "../data/domain_rules.json";
import { initSignals, renderSignals } from "../src/signals-ui.js";

const params = new URLSearchParams(location.search);
if (params.get("theme")) document.documentElement.dataset.theme = params.get("theme");
if (params.get("role")) localStorage.setItem("signalsRole", params.get("role"));

// Take the Signals part of the app's own page, so the web build can't drift from it.
const page = new DOMParser().parseFromString(appPage, "text/html");
document.body.append(page.getElementById("signals"), page.getElementById("roles-dialog"));

await initSignals({ domainRules: structuredClone(domainRules), showToast: (m) => console.log("toast:", m), discuss: null });
renderSignals();
