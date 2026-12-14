{
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const icon = (n, cls = "i") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ""}</svg>`;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const IDS = Array.from({ length: 17 }, (_, i) => `s${i + 1}`);
const STAGE_ICON = { setup: "plug-zap", watch: "layout-dashboard", review: "file-text", decide: "lightbulb", plan: "clipboard-list", cycle: "chart-line", keep: "archive" };
const STAGE_LINE = { setup: "Connect, scope, profile, standards, baseline", watch: "New and worsening patterns", review: "One page, in decision order", decide: "Options with sources, or your own", plan: "A drafted cycle you edit", cycle: "Test small, compare with baseline", keep: "A record and a report" };
const ORIGIN = { "Threadline's draft": ["draft", "sparkles"], "From the records": ["", "file-text"], "Checked by code": ["ok", "circle-check"], "From people": ["", "users"] };
const PICKS = [["normal", "Normal for us"], ["monitor", "Keep monitoring"], ["dig", "Dig into it now"], ["not", "Not a real issue"]];
const state = { version: "general", i: 0, guide: false, sel: {}, checked: {}, ckStep: {}, edits: {}, picks: {}, option: {}, added: {}, confirmed: {}, calib: {}, adopted: {}, notes: {}, own: {}, conn: {}, scope: {} };
const observers = [];

const stageOf = id => CONTENT.stages.find(s => s.screens.includes(id));
const key = k => `${state.version}:${k}`;
function cur() {
  const id = IDS[state.i], own = CONTENT.versions[state.version];
  const fallback = !own.screens[id];
  const v = fallback ? CONTENT.versions.general : own;
  return { id, v, d: v.screens[id], fallback };
}
const origin = o => { const [c, n] = ORIGIN[o] || ["", "info"]; return `<span class="chip ${c}">${icon(n)}${esc(o)}</span>`; };
const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const unit = d => /%/.test(d.measure) ? "%" : "";
const val = (k, dflt) => state.edits[key(k)] ?? dflt;
const SUB = { s2: "Connect", s3: "Scope", s4: "Profile", s5: "Standards", s6: "Baseline", s8: "Thread", s9: "Supporting view", s11: "Draft plan", s12: "Calibration", s13: "Do", s14: "Cycle 1", s15: "Cycle 2", s16: "Record", s17: "Report" };
function rate(t) {
  const end = t.span.split(" ").pop();
  if (end !== "Oct") return [`None since ${end}`, "minus"];
  const prior = t.trend.slice(0, -3), last = t.trend.slice(-3).reduce((a, b) => a + b, 0);
  const pct = Math.round((last / (prior.reduce((a, b) => a + b, 0) / prior.length * 3) - 1) * 100), tail = ` · last 3 months vs the ${prior.length} before`;
  if (Math.abs(pct) < 5) return ["Steady" + tail, "minus"];
  return [(pct > 0 ? "Up " : "Down ") + Math.abs(pct) + "%" + tail, pct > 0 ? "trending-up" : "trending-down"];
}
const isWide = () => matchMedia("(min-width: 1100px)").matches;
const toneOf = it => it.kind === "watch" ? (it.tone || "normal") : "dig";
function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("show"), 2600); }

/* ---------- screens ---------- */
const S = {};
S.s1 = d => `<h2>${esc(d.title)}</h2><p class="sub">${esc(d.sub)}</p>
  <div class="journey">${CONTENT.stages.map((s, i) => `<button type="button" class="jstep rise" style="--i:${i}" data-go="${IDS.indexOf(s.screens[0])}"><span class="ico">${icon(STAGE_ICON[s.id])}</span><strong>${esc(s.name)}</strong><span>${esc(STAGE_LINE[s.id])}</span></button>`).join("")}</div>
  <div class="actions"><button type="button" class="btn primary" data-go="1">Start the walkthrough ${icon("chevron-right")}</button></div>`;

const CX_STATUS = { Pilot: ["ok", "plug-zap", "Pilot"], Planned: ["", "calendar-clock", "Planned"], Later: ["", "clock", "Later"] };
const cxChip = st => { const [c, n, t] = CX_STATUS[st] || ["", "info", st]; return `<span class="chip ${c}">${icon(n)}${esc(t)}</span>`; };
const cxLayers = () => `<figure class="tl-layers" aria-label="How Threadline connects">${CONTENT.layers.map((l, i) => `${i ? `<span class="tl-arrow" aria-hidden="true">${icon("arrow-right", "i tl-ar-r")}${icon("arrow-down", "i tl-ar-d")}</span>` : ""}<div class="tl-layer rise" style="--i:${i}"><div class="tl-lh">${icon(l.icon)}<strong>${esc(l.name)}</strong></div>${l.lines ? `<ul>${l.lines.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<ul>${l.ways.map(([w, t]) => `<li><span>${esc(w)}</span><span class="tl-when ${t === "First" ? "first" : ""}">${esc(t)}</span></li>`).join("")}</ul>`}</div>`).join("")}</figure>`;
function cxScopeOn(g, i) { const k = key(`scope:${g.id}:${i}`); return state.scope[k] ?? g.scope[i].on; }
S.s2 = d => { const sel = Math.min(state.conn[key("conn")] ?? 0, d.groups.length - 1), g = d.groups[sel], locked = g.status === "Later";
  const on = g.scope.filter((_, i) => cxScopeOn(g, i)).length;
  return `<h2>${esc(d.title)}</h2><p class="sub">${esc(d.sub)}</p>
  <div class="tl-sec"><h3>How it fits together</h3>${cxLayers()}</div>
  <div class="tl-conn">
    <div class="tl-sec"><div class="tl-head"><h3>${esc(d.plan)}</h3><span class="tl-legend">${cxChip("Pilot")}<span>first wave</span>${cxChip("Planned")}${cxChip("Later")}</span></div>
      <div class="tl-cards">${d.groups.map((x, i) => `<button type="button" class="tl-card rise" style="--i:${i}" data-conn="${i}" aria-pressed="${i === sel}"><span class="ico">${icon(x.icon)}</span><span class="tl-ct"><strong>${esc(x.name)}</strong><span class="meta">${esc(x.eg)}</span></span>${cxChip(x.status)}</button>`).join("")}</div></div>
    <section class="tl-scope" aria-labelledby="tl-scope-h"><h3 id="tl-scope-h" tabindex="-1">What Threadline reads: ${esc(g.name)}</h3>
      <div class="meta tl-how">${cxChip(g.status)}<span>${esc(g.how)} · Read-only</span></div>
      <div class="group">${g.scope.map((x, i) => { const v = cxScopeOn(g, i); return `<div class="row"><div class="grow"><div>${esc(x.label)}</div><div class="meta">${esc(x.kind)}</div></div><button type="button" class="tl-switch" role="switch" aria-checked="${v}" data-scope="${sel}:${i}" aria-label="Read ${esc(x.label)}" ${locked ? 'aria-disabled="true"' : ""}><i></i><span>${v ? "Read" : "Off"}</span></button></div>`; }).join("")}
      ${(g.never || []).map(x => `<div class="row tl-never">${icon("lock")}<div class="grow"><div>${esc(x)}</div><div class="meta">Never read</div></div></div>`).join("")}</div>
      <div class="chips tl-facts"><span class="chip">${icon("eye")}Read-only</span><span class="chip">${icon("shield-check")}Scoped to your program</span><span class="chip">${icon("database")}Stored in Canada</span><span class="chip">${icon("file-text")}Every flag links to its record</span></div>
      <div class="actions">${locked ? `<span class="meta">Not part of the first wave. Shown for planning only.</span>` : `<button type="button" class="btn primary" data-toast="In the product, this sends the request to your privacy and IT review. Nothing connects until it is approved.">${icon("shield-check")}Request privacy review</button><span class="meta">${on} of ${g.scope.length} selected</span>`}</div>
    </section>
  </div>
  <div class="note">${icon("shield-check")}<span>${esc(d.note)}</span></div>`; };

S.s3 = d => `<h2>${esc(d.title)}</h2><p class="sub">${esc(d.sub)}</p>
  <div class="cols2"><div class="group"><div class="row"><h3>In your program</h3></div>${d.inScope.map((s, i) => `<div class="row rise" style="--i:${i}">${icon("circle-check")}<span>${esc(s)}</span></div>`).join("")}</div>
  <div class="group"><div class="row"><h3>Never shown to you</h3></div>${d.outScope.map((s, i) => `<div class="row rise" style="--i:${i + 3}">${icon("lock")}<span>${esc(s)}</span></div>`).join("")}</div></div>
  <div class="note">${icon("shield-check")}<span>${esc(d.note)}</span></div>`;

S.s4 = d => { const ok = state.confirmed[key("profile")];
  return `<h2>${esc(d.title)}</h2><p class="sub">${esc(d.sub)}</p>
  <div class="group">${d.groups.map((g, i) => `<div class="row rise" style="--i:${i}"><div class="grow"><div class="meta" style="margin-bottom:8px">${esc(g.label)}</div><div class="chips">${g.items.map(x => `<span class="chip">${esc(x)}</span>`).join("")}</div></div></div>`).join("")}</div>
  <div class="actions"><button type="button" class="btn ${ok ? "" : "primary"}" id="confirm-profile" aria-pressed="${!!ok}">${icon("circle-check")}${ok ? "Confirmed by you" : "Confirm profile"}</button><button type="button" class="btn" data-toast="Items can be edited or removed. Changes are logged with your role.">${icon("notebook-pen")}Edit</button>${origin("Threadline's draft")}</div>`; };

S.s5 = d => `<h2>${esc(d.title)}</h2><p class="sub">${esc(d.sub)}</p>
  <div class="group">${d.items.map((s, i) => `<div class="row rise" style="--i:${i}"><span class="ico">${icon("book-open")}</span><div class="grow"><div>${esc(s.name)}</div><div class="meta">${esc(s.ref)} · ${esc(s.why)}</div></div>${s.state === "Confirmed" ? `<span class="chip ok">${icon("circle-check")}Confirmed</span>` : `<button type="button" class="btn quiet" data-toast="The program uploads its own licensed copy. Threadline never stores paid standards text it was not given.">${icon("upload")}${esc(s.state)}</button>`}</div>`).join("")}</div>
  ${d.compare ? compareBlock(d.compare) : ""}
  <div class="actions"><button type="button" class="btn" data-toast="Local policies and licensed standards can be added at any time.">${icon("upload")}Upload your own standards or policies</button></div>`;
function compareBlock(c) { const sel = state.picks[key("std")] ?? c.pick;
  return `<div class="cmp rise" style="--i:3"><div class="chips" style="margin-bottom:8px">${origin("Threadline's draft")}</div><h3>${esc(c.title)}</h3><p class="sub" style="margin-bottom:14px">${esc(c.note)}</p>
  <div class="cmp-grid"><div class="shared"><div class="lh">What they share</div><ul>${c.shared.map(x => `<li>${icon("circle-check")}<span>${esc(x)}</span></li>`).join("")}</ul></div>
  <div class="opts">${c.options.map((o, i) => `<button type="button" class="opt" data-std="${i}" aria-pressed="${sel === i}"><span class="chips"><strong>${esc(o.name)}</strong><span class="chip ${i === 0 ? "ok" : ""}">${esc(o.tag)}</span></span><span><span class="lh">Where it differs: </span>${esc(o.differs)}</span>${sel === i ? `<span class="chip warn">${icon("upload")}Upload your licensed copy</span>` : ""}</button>`).join("")}</div></div></div>`; }

S.s6 = d => `<h2>${esc(d.title)}</h2><p class="sub">${esc(d.sub)}</p>
  <div class="group">${d.themes.map((t, i) => { const p = state.picks[key("t" + i)] ?? t.pick, mx = Math.max(...t.trend), mn = Math.min(...t.trend) - 1;
    return `<div class="theme rise" data-tone="${p}" style="--i:${i}"><div><strong>${esc(t.name)}</strong><div class="desc">${esc(t.desc)}</div><div class="meta">${t.count} ${esc(t.noun)} · ${esc(t.span)} · ${esc(t.src)}</div><div class="rate">${icon(rate(t)[1])}${esc(rate(t)[0])}</div></div>
    <div><div class="sparkfig" data-trend="${t.trend.join(",")}" aria-hidden="true"><svg></svg></div><div class="spark-cap">${esc(t.noun[0].toUpperCase() + t.noun.slice(1))} per month · ${esc(t.span.split(" ").pop())}: ${t.trend[t.trend.length - 1]}</div></div>
    <div class="choice">${PICKS.map(([k, l]) => `<button type="button" class="t-${k}" data-pick="${i}:${k}" aria-pressed="${p === k}"><i class="dot"></i>${l}</button>`).join("")}</div>
    ${p === "dig" ? `<div class="hint">Opens a Thread for review</div>` : p === "normal" ? `<div class="hint">Watched; flagged only if it changes</div>` : p === "not" ? `<div class="hint">Sent back to tune the engine</div>` : `<div class="hint">Watched closely, weekly summary</div>`}</div>`; }).join("")}</div>
  <div class="note">${icon("info")}<span>A change in how often something is reported is not always a change in the problem. Where a direct measure exists, such as tracking board times, Threadline checks both.</span></div>`;

S.s7 = (d, v) => { const sel = state.sel[key("dash")] ?? d.items.findIndex(x => x.kind === "worse"), pv = d.items[sel];
  const lead = it => it.kind === "new" ? `<span class="pulse" aria-hidden="true"></span><span class="chip hot">New</span>` : it.kind === "worse" ? `<span class="chip hot">${icon("trending-up")}Getting worse</span>` : `<span class="chip tone-${it.tone || "normal"}">${icon("eye")}${it.tone === "monitor" ? "Monitoring" : "Normal for us"}</span>`;
  const more = d.stats[2].value - d.items.filter(x => x.kind === "watch").length;
  const pvBtn = pv.kind === "worse" ? `<button type="button" class="btn primary" data-go="7">Open Thread ${icon("chevron-right")}</button>` : pv.kind === "new" ? `<button type="button" class="btn primary" data-toast="Opens as a new Thread for review.">Review ${icon("chevron-right")}</button>` : `<button type="button" class="btn" data-go="5">Adjust baseline</button>`;
  return `<h2>${esc(d.title)}</h2><p class="sub">${esc(d.sub)}</p>
  <div class="dash"><div>
  <div class="stats">${d.stats.map((s, i) => `<div class="stat rise ${i < 2 ? "hot" : ""}" style="--i:${i}"><b data-count="${s.value}">${s.value}</b><span>${esc(s.label)}</span></div>`).join("")}</div>
  <div class="group">${d.items.map((it, i) => { const go = it.kind === "worse";
    return `<div class="row rise ${go ? "alert" : ""} ${i === sel ? "sel" : ""}" style="--i:${i + 3}" data-sel="${i}" ${go ? `data-go="7"` : ""} role="button" tabindex="0">${lead(it)}<div class="grow"><div>${esc(it.name)}</div><div class="meta">${esc(it.meta)}</div></div>${go ? `<span class="chip move">Needs your review</span>${icon("chevron-right")}` : ""}</div>`; }).join("")}${more > 0 ? `<div class="row"><span class="meta">${more} more themes steady</span></div>` : ""}</div></div>
  <aside class="preview desk group" data-tone="${toneOf(pv)}"><div class="pv-in"><div class="chips">${lead(pv)}</div><h3 style="margin-top:12px;font-size:20px">${esc(pv.name)}</h3><div class="meta">${esc(pv.meta)}</div>
  <div class="bars" role="img" aria-label="${esc(pv.unit)} per week, last 8 weeks: ${pv.trend.join(", ")}">${pv.trend.map((n, i) => `<div class="wk ${i === 7 ? "now" : ""}" style="--h:${(n / Math.max(...pv.trend, 1)) * 100}%;--i:${i}"><span>${n}</span></div>`).join("")}</div><div class="spark-cap">${esc(pv.unit[0].toUpperCase() + pv.unit.slice(1))} per week, last 8 weeks · This week: ${pv.trend[7]}</div>
  <p>${esc(pv.note)}</p><div class="actions" style="margin-top:8px">${pvBtn}</div></div></aside></div>`; };

function checkInfo(d) {
  const m = /(\d+) reports/.exec(d.real[0].text), n = m ? m[1] : "0", r = (d.records || []).length, c = d.real.length + d.why.length;
  return { steps: [`Reading ${n} reports and ${r} records`, "Checking quotes and numbers against the sources", `${c} claims traced to their sources`], sum: `Read ${n} reports and ${r} records · ${c} claims traced to their sources` };
}
S.s8 = d => { const added = state.added[key("rev")], ck = checkInfo(d), done = state.checked[key("s8")] || reduced(), pend = done ? "rise" : "pending";
  const list = (a) => `<ul>${a.map(x => `<li data-refs="${(x.refs || []).join(",")}"><span class="t">${esc(x.text)}</span>${origin(x.origin)}${(x.refs || []).map(r => `<span class="ref">${esc(r)}</span>`).join("")}</li>`).join("")}</ul>`;
  return `<div class="grid2"><div><div class="chips" style="margin-bottom:10px"><span class="chip hot">${icon("trending-up")}Getting worse</span><span class="chip move">Needs your review</span></div><h2>${esc(d.title)}</h2>
  <div class="checkrun" ${done ? "hidden" : ""}><div class="ck-steps">${ck.steps.map((t, i) => `<div class="step" data-step="${i}"><span class="ck-ic" aria-hidden="true">${icon("circle-check")}</span><span>${esc(t)}</span></div>`).join("")}</div><button type="button" class="btn quiet" data-skip>Skip</button><span class="sr" id="ck-live" aria-live="polite"></span></div>
  <p class="check-sum" tabindex="-1" ${done ? "" : "hidden"}>${icon("circle-check")}<span>${esc(ck.sum)}</span></p>
  <div class="sec rise" style="--i:0"><h3>What happened</h3><p style="margin:0">${esc(d.what)}</p></div>
  <div class="sec ${pend}" style="--i:1"><h3>Is it real?</h3>${list(d.real)}</div>
  <div class="sec ${pend}" style="--i:2"><h3>Why it happens</h3>${list(d.why)}</div>
  <div class="sec ${pend}" style="--i:3"><h3>What could be done</h3><ul>${d.could.map(c => `<li><span class="t">${esc(c)}</span></li>`).join("")}</ul></div>
  <div class="sec ${pend}" style="--i:4"><h3>Decide</h3><button type="button" class="btn primary" data-go="9">See the options ${icon("chevron-right")}</button></div></div>
  <aside class="side"><div class="group records desk"><div class="row"><h3 style="margin:0">Records</h3><span class="meta">Select a claim to see its sources</span></div>${(d.records || []).map(r => `<div class="rec" data-rec="${esc(r.id)}"><div class="meta"><span class="rid">${esc(r.id)}</span> · ${esc(r.src)} · ${esc(r.when)}</div><div>${esc(r.text)}</div></div>`).join("")}</div>
  <div class="group" style="margin-top:16px"><div class="row"><h3>Reviewers</h3></div>${d.reviewers.map(r => `<div class="row"><span class="ico">${icon("users")}</span><div class="grow"><div>${esc(r.name)}</div><div class="meta">${esc(r.role)}</div></div></div>`).join("")}
  ${added ? `<div class="row rise"><span class="ico">${icon("user-plus")}</span><div class="grow"><div>${esc(d.addCandidate.name)}</div><div class="meta">${esc(d.addCandidate.role)}</div></div><span class="chip">Supporting</span></div>` : ""}
  <div class="row">${added ? `<span class="meta">Sees this Thread only, as a short card.</span>` : `<button type="button" class="btn" id="add-reviewer">${icon("user-plus")}Add supporting reviewer</button>`}</div></div></aside></div>`; };

S.s9 = d => `<h2>${esc(d.title)}</h2><p class="sub">Supporting reviewers see this Thread only, as a short card, and can add context.</p>
  <div class="phone rise"><div class="notch"></div><span class="chip move">Input requested</span><h3 style="margin-top:12px;font-size:20px">${esc(d.card.headline)}</h3><p>${esc(d.card.ask)}</p>
  <ul style="padding-left:18px;margin:0 0 16px">${d.card.points.map(p => `<li>${esc(p)}</li>`).join("")}</ul>
  <label class="f"><span class="lh">Add context</span><textarea id="f-context" rows="4">${esc(val("context", d.context))}</textarea></label>
  <button type="button" class="btn primary" style="width:100%;justify-content:center" data-toast="Added to the Thread as staff context, with your role.">Add to the Thread</button>
  <div class="note" style="font-size:14px">${icon("lock")}<span>Decision: primary reviewers</span></div></div>`;

S.s10 = d => { const sel = state.option[key("opt")] ?? d.options.findIndex(o => o.pick), own = state.own[key("own")];
  return `<h2>${esc(d.title)}</h2><p class="sub">${esc(d.sub)}</p>
  <div class="opts">${d.options.map((o, i) => `<button type="button" class="opt rise" style="--i:${i}" data-opt="${i}" aria-pressed="${sel === i && !own}"><strong>${esc(o.name)}</strong><span>${esc(o.detail)}</span><span class="meta"><span class="chip">${icon("book-open")}${esc(o.source)}</span><span class="chip">Effort: ${esc(o.effort)}</span>${origin("Threadline's draft")}</span></button>`).join("")}</div>
  ${own ? `<label class="f rise" style="margin-top:16px"><span class="lh">Your own option ${origin("From people")}</span><textarea id="f-own" rows="3">${esc(val("own", ""))}</textarea></label>` : ""}
  <div class="actions"><button type="button" class="btn" id="write-own" aria-pressed="${!!own}">${icon("notebook-pen")}Write your own</button><button type="button" class="btn primary" data-go="10">Plan this option ${icon("chevron-right")}</button></div>`; };

const field = (k, label, text, rows = 2) => { const v = val(k, text), edited = v !== text;
  return `<label class="f"><span class="lh">${label} <span data-origin="${k}">${edited ? origin("From people").replace("From people", "Edited by you") : origin("Threadline's draft")}</span></span><textarea id="f-${k}" data-edit="${k}" data-orig="${esc(text)}" rows="${rows}">${esc(v)}</textarea></label>`; };
const measures = d => `<div class="group">${d.measures.map(m => `<div class="mrow"><span>${esc(m.name)}</span><span class="chip">${esc(m.type)}</span><span class="chip ${m.source === "feed" ? "ok" : "warn"}">${icon(m.source === "feed" ? "radio" : "notebook-pen")}${m.source === "feed" ? "From the feed" : "Tracked by hand"}</span></div>`).join("")}</div>`;

S.s11 = (d, v) => `<div class="chips" style="margin-bottom:10px"><span class="chip">${icon("clipboard-list")}${esc(d.method)}</span>${origin("Threadline's draft")}</div><h2>${esc(d.title)}</h2><p class="sub">Drafted from the Thread. All fields are editable.</p>
  <div class="grid2"><div class="rise">${field("aim", "Aim", d.fields.aim)}${field("change", "Change", d.fields.change, 3)}${field("test", "Small test", d.fields.test)}${field("prediction", "Prediction", d.fields.prediction)}</div>
  <div class="rise" style="--i:2"><div class="group checks desk" style="margin-bottom:18px">${checksHTML(d, v, val("test", d.fields.test))}</div><h3>Measures</h3>${measures(d)}<div class="facts" style="grid-template-columns:repeat(2,minmax(0,1fr));margin-top:16px"><div>Owner<b>${esc(d.owner)}</b></div><div>Supporting<b>${esc(d.supports)}</b></div><div>Start<b>${esc(d.start)}</b></div><div>Review<b>${esc(d.review)}</b></div></div></div></div>`;
function checksHTML(d, v, test) { const c = v.screens.s12, changed = test !== d.fields.test;
  return `<div class="row"><h3 style="margin:0">Checks</h3>${origin("Threadline's draft")}</div>
  <div class="ck ok">${icon("circle-check")}<span>Measures cover the outcome, a process and a balancing measure.</span></div>
  ${changed ? `<div class="ck warn calib-live">${icon("sliders-horizontal")}<div><p class="k" style="margin:0 0 6px">${esc(c.note)}</p><p style="margin:0 0 6px"><span class="k">Why: </span>${esc(c.reason)}</p><p style="margin:0 0 10px"><span class="k">Suggestion: </span>${esc(c.suggestion)}</p><button type="button" class="btn primary" id="check-use">Use the suggestion</button></div></div>`
    : `<div class="ck ok">${icon("circle-check")}<span>The small test is narrow enough to read by the review date. Edit it to see calibration.</span></div>`}
  <div class="ck ok">${icon("circle-check")}<span>Review on ${esc(d.review)} leaves time to study the results.</span></div>`; }

S.s12 = d => { const c = state.calib[key("c")];
  return `<h2>${esc(d.title)}</h2><p class="sub">Example: the small test is widened. Threadline checks the rest of the plan against it.</p>
  <div class="grid2"><div class="rise"><label class="f"><span class="lh">Small test ${c === "suggest" ? origin("Threadline's draft") : `<span class="chip">${icon("users")}Edited by you</span>`}</span><textarea rows="2" readonly>${esc(c === "suggest" ? d.from : d.to)}</textarea></label>
  <div class="meta" style="color:var(--muted);font-size:14px">Was: ${esc(d.from)}</div></div>
  <div class="calib"><h3>${icon("sliders-horizontal")}Calibration</h3><p class="k">${esc(d.note)}</p><p><span class="k">Why: </span>${esc(d.reason)}</p><p><span class="k">Suggestion: </span>${esc(d.suggestion)}</p>
  <div class="actions" style="margin-top:12px"><button type="button" class="btn primary" id="use-suggestion">Use the suggestion</button><button type="button" class="btn" id="keep-mine">Keep my change</button></div>
  ${c ? `<div class="done-line">${icon("circle-check")}${c === "suggest" ? "Test set back to the focused version." : "Kept your change. The trade-off is noted on the plan."}</div>` : ""}</div></div>`; };

S.s13 = d => { const extra = state.notes[key("n")] || [];
  return `<h2>${esc(d.title)}</h2><p class="sub">${esc(d.sub)}</p>
  <div class="grid2"><div class="log">${[...d.logs, ...extra].map((l, i) => `<div class="e rise" style="--i:${i}"><div class="w">${esc(l.when)} · ${esc(l.who)}</div><div>${esc(l.text)}</div></div>`).join("")}</div>
  <div class="group" style="padding:16px"><label class="f" style="margin-bottom:10px"><span class="lh">Log an observation</span><input type="text" id="f-obs" placeholder="What did you notice?"></label><button type="button" class="btn" id="log-obs">${icon("plus")}Log it</button></div></div>`; };

const caption = (d, v) => `<p class="cap">${esc(v.thread)}. ${esc(d.measure)} by week; ${d.better} is better.</p>`;
const chart = (d, series) => `<div class="fig" data-chart='${esc(JSON.stringify({ series, aim: d.aim, unit: unit(d), better: d.better }))}'><svg aria-label="${esc(d.measure)} by week"></svg></div>`;

S.s14 = (d, v) => { const u = unit(d), b = median(d.baseline), t = median(d.test);
  return `<div class="chips" style="margin-bottom:10px"><span class="chip">${icon("chart-line")}Cycle 1 · Study</span>${origin("Checked by code")}</div><h2>${esc(d.result)}</h2>${caption(d, v)}
  <div class="kpis"><div class="kpi rise"><b data-count="${b}">${b}${u}</b><span>Baseline median</span></div><div class="kpi rise" style="--i:1"><b data-count="${t}">${t}${u}</b><span>Test median</span></div><div class="kpi rise" style="--i:2"><b>${d.aim}${u}</b><span>Aim</span></div></div>
  ${chart(d, [["Baseline", d.baseline, "base"], ["Cycle 1", d.test, "c1"]])}
  <div class="flags">${d.flags.map(f => `<div>${icon("triangle-alert")}<span>${esc(f)}</span></div>`).join("")}<div>${icon("circle-check")}<span>${esc(d.balance)}</span></div></div>
  <div class="actions"><button type="button" class="btn" data-toast="In this example the team adapts first. Adopt is one click.">Adopt</button><button type="button" class="btn primary" data-go="14">Adapt: ${esc(d.adapt)}</button><button type="button" class="btn" data-toast="Abandon asks for a reason, kept on the record.">Abandon</button></div>`; };

S.s15 = (d, v) => { const d1 = v.screens.s14, u = unit(d1), m = median(d.test2), on = state.adopted[key("a")];
  return `<div class="chips" style="margin-bottom:10px"><span class="chip">${icon("chart-line")}Cycle 2 · Study</span>${origin("Checked by code")}<span class="chip status ${on ? "ok" : "warn"}">${icon(on ? "eye" : "flag")}${on ? "Watching" : "Testing"}</span></div><h2>${esc(d.result)}</h2>${caption(d1, v)}
  <div class="kpis"><div class="kpi rise"><b>${median(d1.baseline)}${u}</b><span>Baseline median</span></div><div class="kpi rise" style="--i:1"><b>${median(d1.test)}${u}</b><span>Cycle 1</span></div><div class="kpi rise" style="--i:2"><b data-count="${m}">${m}${u}</b><span>Cycle 2</span></div></div>
  ${chart(d1, [["Baseline", d1.baseline, "base"], ["Cycle 1", d1.test, "c1"], ["Cycle 2", d.test2, "c2"]])}
  <div class="flags">${d.flags.map(f => `<div>${icon("circle-check")}<span>${esc(f)}</span></div>`).join("")}</div>
  ${on ? `<div class="done-line">${icon("eye")}${esc(d.adopted)}</div><div class="actions"><button type="button" class="btn primary" data-go="15">See the record ${icon("chevron-right")}</button></div>` : `<div class="actions"><button type="button" class="btn primary" id="adopt">${icon("circle-check")}Adopt</button><button type="button" class="btn" data-toast="Adapt starts cycle 3 with a calibrated plan.">Adapt</button></div>`}`; };

S.s16 = (d, v) => { const people = new Set(d.entries.map(e => e.who).filter(w => w !== "Threadline"));
  return `<h2>${esc(d.title)}</h2><p class="sub">${esc(v.thread)} · ${d.entries.length} steps, ${people.size} people, 2 cycles</p>
  <div class="group">${d.entries.map((e, i) => `<div class="row rise" style="--i:${i}"><span class="meta" style="width:4.5em;white-space:nowrap">${esc(e.when)}</span><span class="chip ${e.who === "Threadline" ? "draft" : ""}">${icon(e.who === "Threadline" ? "sparkles" : "users")}${esc(e.who)}</span><span class="grow">${esc(e.what)}</span></div>`).join("")}</div>
  <div class="actions"><button type="button" class="btn primary" data-go="16">${icon("share")}Export a report</button></div>`; };

S.s17 = (d, v) => { const d1 = v.screens.s14, d2 = v.screens.s15;
  return `<h2>${esc(d.title)}</h2><p class="sub">Generated from the Thread record.</p>
  <article class="sheet"><div class="small">${esc(v.program)} · Prepared for ${esc(d.to)}</div><h2 style="margin-top:6px">${esc(v.thread)}</h2><p>${esc(d.summary)}</p>
  ${chart(d1, [["Baseline", d1.baseline, "base"], ["Cycle 1", d1.test, "c1"], ["Cycle 2", d2.test2, "c2"]])}
  <ul>${d.sections.map(s => `<li>${icon("circle-check")}${esc(s)}</li>`).join("")}</ul><div class="small">Every figure links to the record it came from. Concept sample.</div></article>
  <div class="actions" style="justify-content:center"><button type="button" class="btn primary" data-toast="In the product this downloads a PDF of the report.">${icon("download")}Download PDF</button><button type="button" class="btn" id="copy-summary">${icon("copy")}Copy summary</button><button type="button" class="btn" data-go="0">Start again</button></div>`; };

/* ---------- chart ---------- */
function tangents(p) {
  const n = p.length, m = [], t = [];
  for (let i = 0; i < n - 1; i++) m.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) t.push(i === 0 ? m[0] : i === n - 1 ? m[n - 2] : m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2);
  for (let i = 0; i < n - 1; i++) { if (!m[i]) { t[i] = t[i + 1] = 0; continue; } const a = t[i] / m[i], b = t[i + 1] / m[i], h = a * a + b * b; if (h > 9) { const k = 3 / Math.sqrt(h); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; } }
  return t;
}
function curve(p, t, from = 0, to = p.length - 1) {
  let d = `M${p[from][0]},${p[from][1]}`;
  for (let i = from; i < to; i++) { const dx = (p[i + 1][0] - p[i][0]) / 3; d += `C${p[i][0] + dx},${p[i][1] + t[i] * dx} ${p[i + 1][0] - dx},${p[i + 1][1] - t[i + 1] * dx} ${p[i + 1][0]},${p[i + 1][1]}`; }
  return d;
}
let gid = 0;
function drawSpark(box) {
  const svg = box.querySelector("svg"), W = svg.clientWidth, H = svg.clientHeight, v = box.dataset.trend.split(",").map(Number);
  if (!W || !H) return;
  const mx = Math.max(...v), mn = Math.min(...v), r = mx - mn || 1;
  const p = v.map((y, i) => [3 + (i / (v.length - 1)) * (W - 8), 4 + (1 - (y - mn) / r) * (H - 10)]), t = tangents(p), g = "sg" + (++gid);
  const col = "var(--tone)", last = p[p.length - 1];
  svg.innerHTML = `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".22"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>
    <path class="area" d="${curve(p, t)}L${last[0]},${H}L${p[0][0]},${H}Z" fill="url(#${g})"/><path class="draw" pathLength="1" d="${curve(p, t)}" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round"/>
    <circle cx="${last[0]}" cy="${last[1]}" r="3" fill="${col}"/>`;
}
function drawChart(fig) {
  const svg = fig.querySelector("svg"), o = JSON.parse(fig.dataset.chart), W = svg.clientWidth, H = svg.clientHeight;
  if (!W || !H) return;
  const vals = o.series.flatMap(s => s[1]), all = vals.concat(o.aim), n = vals.length;
  const span = Math.max(...all) - Math.min(...all), step = span > 30 ? 10 : span > 12 ? 5 : span > 5 ? 2 : 1;
  const lo = Math.max(0, Math.floor((Math.min(...all) - step) / step) * step), hi = Math.ceil((Math.max(...all) + step) / step) * step;
  const L = 44, R = 18, T = 30, B = 34, gap = (W - L - R) / n, x = i => L + gap * (i + 0.5), y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const col = { base: "var(--muted)", c1: "color-mix(in srgb,var(--blue) 60%,var(--muted))", c2: "var(--blue)" };
  const p = vals.map((v, i) => [x(i), y(v)]), t = tangents(p), g = "cg" + (++gid);
  const base = o.series[0][1], bm = [...base].sort((a, b) => a - b), med = bm.length % 2 ? bm[bm.length >> 1] : (bm[bm.length / 2 - 1] + bm[bm.length / 2]) / 2;
  let out = `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--blue)" stop-opacity=".16"/><stop offset="1" stop-color="var(--blue)" stop-opacity="0"/></linearGradient></defs>`;
  const ticks = []; for (let v = lo; v <= hi; v += step * ((hi - lo) / step > 6 ? 2 : 1)) ticks.push(v);
  out += ticks.map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-opacity=".7"/><text x="${L - 10}" y="${y(v) + 4}" text-anchor="end">${v}${o.unit}</text>`).join("");
  let k = 0;
  o.series.forEach(([name, s, c], si) => {
    const x0 = L + gap * k, x1 = L + gap * (k + s.length);
    if (si > 0) out += `<rect class="band" x="${x0}" y="${T - 22}" width="${x1 - x0}" height="${H - B - T + 22}" rx="8" fill="var(--blue)" fill-opacity="${si === 1 ? 0.05 : 0.09}"/>`;
    out += `<text x="${(x0 + x1) / 2}" y="${H - 10}" text-anchor="middle" style="fill:${col[c]};font-weight:600">${esc(name)}</text>`;
    k += s.length;
  });
  out += `<line x1="${L}" x2="${W - R}" y1="${y(med)}" y2="${y(med)}" stroke="var(--muted)" stroke-dasharray="2 4"/><text x="${L + 8}" y="${y(med) + (o.better === "lower" ? -8 : 16)}" text-anchor="start">Baseline median ${med}${o.unit}</text>`;
  out += `<line x1="${L}" x2="${W - R}" y1="${y(o.aim)}" y2="${y(o.aim)}" stroke="var(--blue)" stroke-width="1.5" stroke-dasharray="6 5"/><text x="${L + 8}" y="${y(o.aim) - 8}" text-anchor="start" style="fill:var(--blue);font-weight:600">Aim ${o.aim}${o.unit}</text>`;
  out += `<path class="area" d="${curve(p, t)}L${p[n - 1][0]},${H - B}L${p[0][0]},${H - B}Z" fill="url(#${g})"/>`;
  k = 0;
  o.series.forEach(([, s, c], si) => {
    const from = Math.max(0, k - 1), to = k + s.length - 1;
    out += `<path class="ln draw" pathLength="1" style="animation-delay:${si * 0.35}s" stroke="${col[c]}" d="${curve(p, t, from, to)}"/>`;
    k += s.length;
  });
  const lp = p[n - 1];
  out += `<circle cx="${lp[0]}" cy="${lp[1]}" r="9" fill="var(--blue)" fill-opacity=".15"/><circle cx="${lp[0]}" cy="${lp[1]}" r="4.5" fill="var(--blue)" stroke="var(--surface)" stroke-width="2"/><text x="${lp[0] - 12}" y="${lp[1] - 14}" text-anchor="end" style="fill:var(--ink);font-weight:600">${vals[n - 1]}${o.unit}</text>`;
  svg.innerHTML = out;
}

/* ---------- render ---------- */
function counters(root) {
  if (reduced()) return;
  root.querySelectorAll("[data-count]").forEach(el => {
    const end = +el.dataset.count, suf = el.textContent.replace(/^[\d.]+/, ""), t0 = performance.now();
    const step = t => { const p = Math.min(1, (t - t0) / 700), e = 1 - (1 - p) ** 3; el.textContent = (Number.isInteger(end) ? Math.round(end * e) : (end * e).toFixed(1)) + suf; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
const NAV = [["dashboard", "Dashboard", "layout-dashboard", "s7"], ["threads", "Threads", "file-text", "s8"], ["plans", "Plans", "clipboard-list", "s11"], ["results", "Results", "chart-line", "s13"], ["records", "Records and reports", "archive", "s16"]];
const NAV_OF = id => { const n = +id.slice(1); return n >= 2 && n <= 6 ? "setup" : n === 7 ? "dashboard" : n <= 10 && n >= 8 ? "threads" : n <= 12 && n >= 11 ? "plans" : n <= 15 && n >= 13 ? "results" : n >= 16 ? "records" : ""; };
function sidebar(id) {
  const own = CONTENT.versions[state.version], cur_ = NAV_OF(id), badge = own.screens.s7.items.filter(x => x.kind === "worse").length;
  const item = (k, l, ic, to, extra = "") => `<button type="button" class="nav-item" data-item="${k}" data-go="${IDS.indexOf(to)}" ${cur_ === k ? 'aria-current="page"' : ""}>${icon(ic)}<span class="lbl">${l}</span>${extra}</button>`;
  return `<nav class="sidebar" aria-label="App">
    <div class="prog-wrap"><button type="button" class="prog" aria-expanded="${!!state.progOpen}" aria-controls="prog-list"><span class="pn">${esc(own.program)}</span>${icon("chevrons-up-down")}</button>
    <div class="prog-list" id="prog-list" ${state.progOpen ? "" : "hidden"}>${Object.entries(CONTENT.versions).map(([k, v]) => `<button type="button" data-version="${k}" aria-pressed="${k === state.version}">${esc(v.program)}</button>`).join("")}</div></div>
    <div class="side-h">Workspace</div>
    ${NAV.map(([k, l, ic, to]) => item(k, l, ic, to, k === "threads" ? `<span class="badge">${badge}</span>` : "")).join("")}
    <div class="side-sep"></div>
    <button type="button" class="nav-item" data-item="trace" aria-disabled="true" data-toast="Trace, the conversation with your documents, is not part of this concept walkthrough.">${icon("message-square")}<span class="lbl">Trace</span><span class="soon">Not in this concept</span></button>
    <div class="side-fill"></div>
    ${item("setup", "Setup", "settings", "s2")}
  </nav>`;
}
const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const KIND_ICON = { Screen: "layout-grid", Thread: "file-text", Alert: "trending-up", Record: "archive", Section: "layout-dashboard" };
let cmdkItems = [], cmdkSel = 0, cmdkOpener = null;
function cmdkAll() {
  const own = CONTENT.versions[state.version], gen = CONTENT.versions.general, out = [];
  const s8 = (own.screens.s8 || gen.screens.s8), s7 = (own.screens.s7 || gen.screens.s7);
  out.push({ kind: "Thread", label: own.thread, sub: "Open the Thread", run: () => go(7) });
  NAV.forEach(([k, l, , to]) => out.push({ kind: "Section", label: l, sub: "Workspace", run: () => go(IDS.indexOf(to)) }));
  out.push({ kind: "Section", label: "Setup", sub: "Workspace", run: () => go(1) });
  s7.items.forEach((it, i) => { if (it.kind !== "worse") out.push({ kind: "Alert", label: it.name, sub: it.meta, run: () => { state.sel[key("dash")] = i; state.i === 6 ? render() : go(6); } }); });
  IDS.forEach((id, i) => { if (id === "s8") return; const sc = own.screens[id] || gen.screens[id], st = stageOf(id); out.push({ kind: "Screen", label: sc.title, sub: st ? `${st.name} · ${SUB[id] || st.name}` : "Overview", run: () => go(i) }); });
  (s8.records || []).forEach(r => out.push({ kind: "Record", label: `${r.id} · ${r.src}`, sub: r.text, run: () => { state.hlRec = r.id; state.i === 7 ? render() : go(7); if (!isWide()) toast("Records show beside the Thread on a wider screen."); } }));
  return out;
}
function cmdkFilter(q) {
  const all = cmdkAll(); q = q.trim().toLowerCase();
  if (!q) return all.slice(0, 9);
  return all.map((it, i) => { const l = it.label.toLowerCase(), sb = (it.sub + " " + it.kind).toLowerCase(); const sc = l.startsWith(q) ? 0 : l.includes(q) ? 1 : sb.includes(q) ? 2 : 9; return [sc, i, it]; })
    .filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 12).map(x => x[2]);
}
function cmdkDraw() {
  const list = $("#cmdk-list");
  list.innerHTML = cmdkItems.length ? cmdkItems.map((it, i) => `<div class="cmdk-item" role="option" id="cmdk-opt-${i}" data-cmdk="${i}" aria-selected="${i === cmdkSel}">${icon(KIND_ICON[it.kind])}<span class="cl"><span class="ct">${esc(it.label)}</span><span class="cs">${esc(it.sub)}</span></span><span class="ckind">${it.kind}</span></div>`).join("") : `<div class="cmdk-empty">No matches. Try a screen name, a Thread or a record number such as R-2.</div>`;
  const inp = $("#cmdk-input");
  if (cmdkItems.length) inp.setAttribute("aria-activedescendant", `cmdk-opt-${cmdkSel}`); else inp.removeAttribute("aria-activedescendant");
  const el = list.querySelector('[aria-selected="true"]'); if (el) el.scrollIntoView({ block: "nearest" });
}
function cmdkOpen() {
  cmdkOpener = document.activeElement;
  $("#cmdk").hidden = false; document.body.style.overflow = "hidden";
  const inp = $("#cmdk-input"); inp.value = ""; cmdkSel = 0; cmdkItems = cmdkFilter(""); cmdkDraw(); inp.focus();
}
function cmdkClose(restore = true) {
  if ($("#cmdk").hidden) return;
  $("#cmdk").hidden = true; document.body.style.overflow = "";
  if (restore) { const o = cmdkOpener && document.contains(cmdkOpener) ? cmdkOpener : $("#search-btn"); if (o) o.focus(); }
}
function cmdkRun(i) { const it = cmdkItems[i]; if (!it) return; cmdkClose(false); it.run(); const h = $("#screen .body h2"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
let ckTimers = [];
function startCheck() {
  const body = $("#screen .body"), k = key("s8"), from = state.ckStep[k] || 0;
  body.classList.add("checking");
  const steps = [...body.querySelectorAll(".checkrun .step")], live = $("#ck-live");
  const show = i => { state.ckStep[k] = i; steps.forEach((x, j) => { x.classList.toggle("on", j === i); x.classList.toggle("done", j < i); }); if (live) live.textContent = steps[i].textContent; };
  show(from);
  for (let i = from + 1; i < steps.length; i++) ckTimers.push(setTimeout(() => show(i), (i - from) * 480));
  ckTimers.push(setTimeout(() => finishCheck(), (steps.length - from) * 480 + 120));
}
function finishCheck(focus) {
  ckTimers.splice(0).forEach(clearTimeout);
  state.checked[key("s8")] = true;
  const body = $("#screen .body");
  if (!body || !body.classList.contains("checking")) return;
  body.classList.remove("checking");
  body.querySelector(".checkrun").hidden = true;
  body.querySelector(".check-sum").hidden = false;
  body.querySelectorAll(".sec.pending").forEach(sec => { sec.classList.remove("pending"); sec.classList.add("rise"); });
  if (focus) body.querySelector(".check-sum").focus({ preventScroll: true });
}
function render() {
  ckTimers.splice(0).forEach(clearTimeout);
  const { id, v, d, fallback } = cur(), own = CONTENT.versions[state.version], st = stageOf(id);
  document.querySelectorAll("#version-switch button").forEach(b => b.setAttribute("aria-pressed", b.dataset.version === state.version));
  const si = st ? CONTENT.stages.indexOf(st) : -1;
  $("#stages").innerHTML = `<div class="track"><i></i></div>` + CONTENT.stages.map((s, i) => `<button type="button" class="stage ${i < si ? "done" : ""} ${i === si ? "now" : ""}" data-go="${IDS.indexOf(s.screens[0])}" aria-current="${i === si}"><b></b><span>${esc(s.name)}</span></button>`).join("");
  placeTrack(si);
  $("#guide").hidden = !state.guide;
  $("#guide-text").textContent = CONTENT.guide[id];
  $("#guide-toggle").setAttribute("aria-pressed", state.guide);
  $("#fallback").hidden = !fallback;
  const where = st ? (st.id === "setup" ? "Setup" : "Signals") : "Overview";
  const scr = $("#screen");
  observers.splice(0).forEach(o => o.disconnect());
  scr.dataset.screen = id;
  scr.innerHTML = `<div class="bar"><span class="dots"><i></i><i></i><i></i></span><span class="where">${where}</span><span class="bp">${esc(v.program)}</span>${["s7", "s8", "s11"].includes(id) ? `<span class="desk-tag">${icon("monitor")}<span class="dt-w">Desktop view</span><span class="dt-n">Wider layout on desktop</span></span>` : ""}<button type="button" class="srch" id="search-btn" aria-label="Search (${MAC ? "Command" : "Control"} K)">${icon("search")}<span class="sl">Search</span><kbd>${MAC ? "⌘K" : "Ctrl K"}</kbd></button><span class="who">You: ${esc(v.you)}</span></div><div class="shell">${sidebar(id)}<div class="main">${st && st.screens.length > 1 ? `<nav class="subnav" aria-label="Steps in ${esc(st.name)}">${st.screens.map(x => `<button type="button" data-go="${IDS.indexOf(x)}" aria-current="${x === id}">${SUB[x]}</button>`).join("")}</nav>` : ""}<div class="body">${S[id](d, v)}</div></div></div>`;
  scr.querySelectorAll(".sparkfig").forEach(f => { const ro = new ResizeObserver(() => drawSpark(f)); ro.observe(f); observers.push(ro); drawSpark(f); });
  scr.querySelectorAll(".fig").forEach(f => { const ro = new ResizeObserver(() => drawChart(f)); ro.observe(f); observers.push(ro); drawChart(f); });
  counters(scr);
  const sn = scr.querySelector(".subnav"), sc = sn && sn.querySelector('[aria-current="true"]');
  if (sc) sn.scrollLeft = sc.offsetLeft - (sn.clientWidth - sc.offsetWidth) / 2;
  scr.querySelectorAll("textarea").forEach(autosize);
  if (id === "s8" && scr.querySelector(".checkrun:not([hidden])")) startCheck();
  if (id === "s8" && state.hlRec) { const r = scr.querySelector(`.rec[data-rec="${CSS.escape(state.hlRec)}"]`); if (r) { r.classList.add("hl"); if (isWide()) setTimeout(() => r.scrollIntoView({ block: "center", behavior: "auto" }), 80); } state.hlRec = null; }
  $("#count").innerHTML = `<b>${state.i + 1}</b> of 17 · ${esc(st ? st.name : "Overview")}`;
  $("#back").disabled = state.i === 0;
  $("#next").disabled = state.i === 16;
  $("#back").style.visibility = state.i === 0 ? "hidden" : "visible";
  $("#next").style.visibility = state.i === 16 ? "hidden" : "visible";
}
function placeTrack(si = placeTrack.si) {
  placeTrack.si = si;
  const nav = $("#stages"), dots = [...nav.querySelectorAll(".stage b")], tr = nav.querySelector(".track");
  if (!dots.length || !tr) return;
  const n = nav.getBoundingClientRect(), c = d => { const r = d.getBoundingClientRect(); return r.left + r.width / 2 - n.left; };
  const x0 = c(dots[0]);
  tr.style.left = x0 + "px"; tr.style.width = (c(dots[dots.length - 1]) - x0) + "px";
  tr.style.top = (dots[0].getBoundingClientRect().top - n.top + dots[0].offsetHeight / 2 - 1) + "px";
  tr.firstElementChild.style.width = Math.max(0, si >= 0 ? c(dots[si]) - x0 : 0) + "px";
}
addEventListener("resize", () => placeTrack());
function autosize(t) { t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; }
function swap(dir) {
  render();
  if (reduced()) return;
  const body = $("#screen .body");
  body.style.setProperty("--dir", dir);
  body.classList.add("enter");
}
function setProg(open) {
  state.progOpen = open;
  const l = $(".prog-list"), b = $(".prog");
  if (l) l.hidden = !open;
  if (b) b.setAttribute("aria-expanded", open);
}
function go(n) {
  n = Math.max(0, Math.min(16, n));
  if (n === state.i) return;
  state.progOpen = false;
  const dir = n > state.i ? 1 : -1;
  state.i = n;
  swap(dir);
  scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" });
}
function rerender(sel) { render(); const el = sel && document.querySelector(sel); if (el) el.focus({ preventScroll: true }); }

/* ---------- events ---------- */
document.addEventListener("click", e => {
  const opt = e.target.closest(".cmdk-item");
  if (opt) return cmdkRun(+opt.dataset.cmdk);
  if (e.target.id === "cmdk") return cmdkClose();
  if (e.target.closest("#search-btn")) return cmdkOpen();
  if (e.target.closest("#cmdk-close")) return cmdkClose();
  if (state.progOpen && !e.target.closest(".prog-wrap")) setProg(false);
  const t = e.target.closest("button,[data-go],[data-sel],li[data-refs]");
  if (!t) return;
  if (t.classList.contains("prog")) return setProg(!state.progOpen);
  if (t.dataset.version) { state.progOpen = false; if (t.dataset.version !== state.version) { state.version = t.dataset.version; swap(0); } return; }
  if (t.id === "guide-toggle") { state.guide = !state.guide; $("#guide").hidden = !state.guide; t.setAttribute("aria-pressed", state.guide); return; }
  if (t.id === "next") return go(state.i + 1);
  if (t.id === "back") return go(state.i - 1);
  if (t.dataset.sel !== undefined && isWide()) { state.sel[key("dash")] = +t.dataset.sel; return rerender(`[data-sel="${t.dataset.sel}"]`); }
  if (t.dataset.refs !== undefined) { if (!isWide()) return; const ids = t.dataset.refs.split(","); document.querySelectorAll("li[data-refs]").forEach(l => l.classList.toggle("on", l === t)); let first; document.querySelectorAll(".rec").forEach(r => { const on = ids.includes(r.dataset.rec); r.classList.toggle("hl", on); if (on && !first) first = r; }); if (first) first.scrollIntoView({ block: "nearest", behavior: reduced() ? "auto" : "smooth" }); return; }
  if (t.id === "check-use") { const ta = $("#f-test"); ta.value = ta.dataset.orig; ta.dispatchEvent(new Event("input", { bubbles: true })); ta.focus(); return; }
  if (t.dataset.conn !== undefined) { state.conn[key("conn")] = +t.dataset.conn; if (isWide()) return rerender(`[data-conn="${t.dataset.conn}"]`); rerender(); const h = $("#tl-scope-h"); if (h) { h.focus({ preventScroll: true }); h.scrollIntoView({ block: "start", behavior: reduced() ? "auto" : "smooth" }); } return; }
  if (t.dataset.scope !== undefined) { if (t.getAttribute("aria-disabled") === "true") return toast("Not part of the first wave. Shown for planning only."); const [gi, i] = t.dataset.scope.split(":").map(Number), g = cur().d.groups[gi], k = key(`scope:${g.id}:${i}`); state.scope[k] = !cxScopeOn(g, i); return rerender(`[data-scope="${t.dataset.scope}"]`); }
  if (t.dataset.go !== undefined) return go(+t.dataset.go);
  if (t.dataset.skip !== undefined) return finishCheck(true);
  if (t.dataset.toast) return toast(t.dataset.toast);
  if (t.dataset.pick) { const [i, k] = t.dataset.pick.split(":"); state.picks[key("t" + i)] = k; return rerender(`[data-pick="${t.dataset.pick}"]`); }
  if (t.dataset.std) { state.picks[key("std")] = +t.dataset.std; return rerender(`[data-std="${t.dataset.std}"]`); }
  if (t.dataset.opt) { state.option[key("opt")] = +t.dataset.opt; state.own[key("own")] = false; return rerender(`[data-opt="${t.dataset.opt}"]`); }
  if (t.id === "write-own") { state.own[key("own")] = !state.own[key("own")]; rerender(); const f = $("#f-own"); if (f) f.focus(); return; }
  if (t.id === "confirm-profile") { state.confirmed[key("profile")] = !state.confirmed[key("profile")]; return rerender("#confirm-profile"); }
  if (t.id === "add-reviewer") { state.added[key("rev")] = true; return rerender(".side .row:last-child"); }
  if (t.id === "use-suggestion") { state.calib[key("c")] = "suggest"; state.edits[key("test")] = cur().d.from; return rerender("#use-suggestion"); }
  if (t.id === "keep-mine") { state.calib[key("c")] = "mine"; state.edits[key("test")] = cur().d.to; return rerender("#keep-mine"); }
  if (t.id === "adopt") { state.adopted[key("a")] = true; return rerender('[data-go="15"]'); }
  if (t.id === "log-obs") { const f = $("#f-obs"), txt = f.value.trim(); if (!txt) { f.focus(); return; } (state.notes[key("n")] ||= []).push({ when: "Today", who: "You", text: txt }); return rerender("#f-obs"); }
  if (t.id === "copy-summary") { const s = cur().d.summary; try { navigator.clipboard.writeText(s).then(() => toast("Summary copied"), () => toast("Copy is blocked here; select the text instead")); } catch (_) { toast("Copy is blocked here; select the text instead"); } return; }
});
document.addEventListener("mousemove", e => { const o = e.target.closest(".cmdk-item"); if (o && +o.dataset.cmdk !== cmdkSel) { cmdkSel = +o.dataset.cmdk; document.querySelectorAll(".cmdk-item").forEach(x => x.setAttribute("aria-selected", x === o)); $("#cmdk-input").setAttribute("aria-activedescendant", o.id); } });
document.addEventListener("mousedown", e => { if (e.target.closest(".cmdk-panel") && !e.target.closest("input,#cmdk-close")) e.preventDefault(); });
document.addEventListener("input", e => {
  const t = e.target;
  if (t.id === "cmdk-input") { cmdkSel = 0; cmdkItems = cmdkFilter(t.value); cmdkDraw(); return; }
  if (t.tagName === "TEXTAREA") autosize(t);
  if (t.id === "f-context") state.edits[key("context")] = t.value;
  if (t.id === "f-own") state.edits[key("own")] = t.value;
  if (t.dataset.edit) {
    const k = t.dataset.edit; state.edits[key(k)] = t.value;
    const lab = document.querySelector(`[data-origin="${k}"]`);
    if (lab) lab.innerHTML = t.value !== t.dataset.orig ? `<span class="chip">${icon("users")}Edited by you</span>` : origin("Threadline's draft");
    if (k === "test") { const box = $(".checks"), c = cur(); if (box) box.innerHTML = checksHTML(c.d, c.v, t.value); }
  }
});
document.addEventListener("keydown", e => {
  if (!e.key) return;
  if ((MAC ? e.metaKey : e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); return $("#cmdk").hidden ? cmdkOpen() : cmdkClose(); }
  if (!$("#cmdk").hidden) {
    if (e.key === "Escape") { e.preventDefault(); return cmdkClose(); }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (cmdkItems.length) { cmdkSel = (cmdkSel + (e.key === "ArrowDown" ? 1 : -1) + cmdkItems.length) % cmdkItems.length; cmdkDraw(); } return; }
    if (e.key === "Enter") { e.preventDefault(); return cmdkRun(cmdkSel); }
    if (e.key === "Tab") { e.preventDefault(); $("#cmdk-input").focus(); }
    return;
  }
  if (e.key === "Escape" && state.progOpen) { setProg(false); const b = $(".prog"); if (b) b.focus(); return; }
  if (e.target.closest("input,textarea")) return;
  if (e.key === "ArrowRight") go(state.i + 1);
  if (e.key === "ArrowLeft") go(state.i - 1);
  if (e.key === "Enter" && e.target.matches(".alert")) go(+e.target.dataset.go);
});
document.querySelectorAll("svg[data-icon]").forEach(s => { s.setAttribute("viewBox", "0 0 24 24"); s.innerHTML = ICONS[s.dataset.icon] || ""; });
render();
}
