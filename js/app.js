/* app.js - MindBridge screens. Each tool is one "module" rendered into #panel.
 * The agent follows the same loop in every tool: Perceive -> Plan -> Act -> Check and explain,
 * and every step is written to the agent trace panel on the right. */
(function () {
  "use strict";
  const { h, $, esc } = Core;
  const M = window.MBModel;
  const state = { phq: Array(9).fill(0), gad: Array(7).fill(0), phqRes: null, gadRes: null, journal: [], risk: null, impact: "some" };

  /* ---------- helpers ---------- */
  function questionBlock(prefix, items, values) {
    const wrap = h("div", {});
    items.forEach((q, i) => {
      const scale = h("div", { class: "scale", role: "radiogroup", "aria-label": q });
      M.ANSWERS.forEach((a, v) => {
        const id = `${prefix}${i}_${v}`;
        const input = h("input", { type: "radio", name: prefix + i, id, value: v });
        if (Number(values[i]) === v) input.checked = true;
        input.addEventListener("change", () => (values[i] = v));
        scale.append(h("label", { for: id }, input, `${a} (${v})`));
      });
      wrap.append(h("div", { class: "q" }, h("div", {}, `${i + 1}. ${q}`), scale));
    });
    return wrap;
  }

  function helpBox(reasons) {
    const list = M.HELP_UK.map((x) => `<li><b>${esc(x.name)}:</b> ${esc(x.how)}</li>`).join("");
    const why = reasons.map((r) => `<li>${esc(r)}</li>`).join("");
    return `<div class="result red" role="alert"><span class="pill red">Safety first</span>
      <h3>Please talk to someone now</h3>
      <p>You deserve support, and you do not have to manage this alone. The agent has paused the normal steps because:</p><ul>${why}</ul>
      <p>If you are in danger, get help straight away:</p><ul>${list}</ul>
      <p><b>This tool does not alert anyone.</b> No one has seen what you wrote, so please contact one of these services, or someone you trust, now.</p></div>`;
  }

  /** If question 9 of the last check-in was above zero, keep the help list at the top of later tools too. */
  function urgentFirst(p) {
    if (state.phqRes && state.phqRes.item9 > 0) p.append(h("div", { html: helpBox(M.crisisCheck("", state.phqRes.item9).reasons) }));
  }

  /** Crisis contacts shown beside every message box all the time, because no word check can catch everything. */
  function alwaysHelp() {
    return h("div", { class: "result amber", role: "note", html: `<b>Need help now?</b> ${M.HELP_UK.map((x) => `<b>${esc(x.name)}:</b> ${esc(x.how)}`).join(". ")}. No one reads what you type here.` });
  }

  /** A "What is this?" panel explaining PHQ-9 and GAD-7 in plain words, with the score bands. */
  function whatIsThis() {
    const d = h("details", { class: "whatis" }, h("summary", {}, "What are PHQ-9 and GAD-7?"));
    d.innerHTML += ["phq", "gad"].map((k) => {
      const i = M.INSTRUMENTS[k];
      return `<p><b>${i.short} (${i.full})</b> measures ${i.measures}. ${esc(i.about)}</p><p class="hint">Score bands: ${i.bands}.</p>`;
    }).join("") + `<p class="hint">Doctors and therapists use these scores to see how you have been feeling and to track whether things are improving. A high score is a reason to talk to someone, not a label.</p>`;
    return d;
  }

  /* ---------- 1. Check-in ---------- */
  function renderCheckin(p) {
    p.append(h("div", { class: "card" },
      h("h2", {}, "Wellbeing check-in: mood and anxiety"),
      h("p", { class: "hint" }, "Over the last 2 weeks, how often have you been bothered by the following problems? These two short questionnaires are used across NHS Talking Therapies. They are a check-in, not a diagnosis."),
      whatIsThis(),
      h("h3", {}, "Mood check: PHQ-9 (Patient Health Questionnaire), measures low mood (depression)"), questionBlock("phq", M.PHQ9, state.phq),
      h("h3", {}, "Anxiety check: GAD-7 (Generalised Anxiety Disorder questionnaire), measures anxiety and worry"), questionBlock("gad", M.GAD7, state.gad),
      h("label", { for: "impact" }, "How much do these problems affect work, home or relationships?"),
      (() => { const s = h("select", { id: "impact" }, ...["none", "some", "severe"].map((v) => h("option", { value: v }, v === "none" ? "Not at all" : v === "some" ? "Somewhat" : "Very much"))); s.value = state.impact; s.onchange = () => (state.impact = s.value); return s; })(),
      h("div", { class: "row" }, h("button", { class: "btn3d", type: "button", id: "runCheckin", onclick: runCheckin }, "Score my answers")),
      h("div", { id: "checkinOut" })));
  }

  function runCheckin() {
    Core.trace("Perceive", "Read 16 check-in answers (PHQ-9 and GAD-7).");
    state.phqRes = M.scorePHQ9(state.phq);
    state.gadRes = M.scoreGAD7(state.gad);
    const safe = M.crisisCheck("", state.phqRes.item9);
    Core.trace("Check", "Safety gate run on PHQ-9 question 9.", safe.stop ? "alert" : "check");
    const out = $("#checkinOut");
    if (safe.stop) {
      out.innerHTML = helpBox(safe.reasons);
      Core.trace("Act", "Normal pathway paused; urgent help shown.", "alert");
      Core.addReport("Safety alert", helpBox(safe.reasons));
      return;
    }
    const care = M.steppedCare(state.phqRes, state.gadRes, state.impact);
    const html = `<p><b>Mood check, PHQ-9 (Patient Health Questionnaire):</b> ${state.phqRes.total} of 27 - ${state.phqRes.band}${state.phqRes.caseness ? " (above the 10-point level at which treatment is usually offered)" : ""}</p>
      <p>${esc(M.explainScore("phq", state.phqRes))}</p>
      <p><b>Anxiety check, GAD-7 (Generalised Anxiety Disorder questionnaire):</b> ${state.gadRes.total} of 21 - ${state.gadRes.band}${state.gadRes.caseness ? " (above the 8-point level at which treatment is usually offered)" : ""}</p>
      <p>${esc(M.explainScore("gad", state.gadRes))}</p>
      <p><span class="pill ${care.colour}">${care.step}</span> ${esc(care.text)}</p>
      <p class="hint">These scores are a check-in, not a diagnosis. Please talk to your GP or therapist about what they mean for you. Example: a PHQ-9 of 17 means low mood on most days, which usually needs more than self-help.</p>`;
    out.innerHTML = `<div class="result ${care.colour}">${html}</div>`;
    Core.trace("Act", `Scored PHQ-9 = ${state.phqRes.total} (${state.phqRes.band}), GAD-7 = ${state.gadRes.total} (${state.gadRes.band}).`);
    Core.trace("Explain", `Suggested ${care.step}; a clinician confirms the step.`, "check");
    Core.addReport("Check-in scores", html);
  }

  /* ---------- 2. Talk to the agent / safety ---------- */
  function renderTalk(p) {
    p.append(h("div", { class: "card" },
      h("h2", {}, "How are you feeling today?"),
      h("p", { class: "hint" }, "Write a few words. The agent checks for safety words first, then picks a helpful next step. It does not give diagnoses or medicine advice."),
      alwaysHelp(),
      h("textarea", { id: "talkText", "aria-label": "How are you feeling", placeholder: "For example: I have been really worried about work and I can't sleep." }),
      h("div", { class: "row" }, h("button", { class: "btn3d", type: "button", onclick: runTalk }, "Send to agent")),
      h("div", { id: "talkOut" })));
  }

  function runTalk() {
    const text = $("#talkText").value;
    Core.trace("Perceive", `Read a ${text.split(/\s+/).filter(Boolean).length}-word message.`);
    const safe = M.crisisCheck(text, 0);
    Core.trace("Check", "Crisis-word safety gate run.", safe.stop ? "alert" : "check");
    if (safe.stop) { $("#talkOut").innerHTML = helpBox(safe.reasons); Core.addReport("Safety alert", helpBox(safe.reasons)); return; }
    const s = M.sentiment(text);
    let plan = "Offer the wellbeing check-in so we can understand how things are.";
    if (s.themes.includes("Sleep")) plan = "Share simple sleep tips and suggest the check-in.";
    if (s.themes.includes("Money")) plan = "Point to free money advice (for example Citizens Advice) and suggest the check-in.";
    if (s.score > 0.3) plan = "Celebrate what is going well and suggest keeping a mood journal.";
    Core.trace("Plan", `Themes found: ${s.themes.join(", ") || "none"}; mood score ${s.score}.`);
    const html = `<p><b>What I picked up:</b> mood score ${s.score} (from -1 very low to +1 very positive); themes: ${s.themes.join(", ") || "none found"}.</p>
      <p><b>Suggested next step:</b> ${esc(plan)}</p>
      <div class="row"><button class="btn3d alt small" type="button" id="goCheck">Start the check-in</button></div>`;
    $("#talkOut").innerHTML = `<div class="result">${html}</div>`;
    $("#goCheck").onclick = () => Core.open("checkin");
    Core.trace("Act", plan, "check");
  }

  /* ---------- 3. Mood journal ---------- */
  function renderJournal(p) {
    p.append(h("div", { class: "card" },
      h("h2", {}, "Mood journal"),
      h("p", { class: "hint" }, "Short daily notes help spot changes early, for example while waiting for therapy. Entries stay on this device."),
      alwaysHelp(),
      h("label", { for: "jText" }, "Today's note"),
      h("textarea", { id: "jText", placeholder: "Went for a walk with a friend and felt a bit calmer." }),
      h("div", { class: "row" }, h("button", { class: "btn3d", type: "button", onclick: addJournal }, "Add entry")),
      h("div", { id: "jOut" })));
    drawJournal();
  }
  function addJournal(textArg) {
    const text = typeof textArg === "string" ? textArg : $("#jText").value;
    if (!text.trim()) return;
    const safe = M.crisisCheck(text, 0);
    if (safe.stop) { $("#jOut").innerHTML = helpBox(safe.reasons); Core.addReport("Safety alert", helpBox(safe.reasons)); Core.trace("Check", "Safety words found in journal.", "alert"); return; }
    const s = M.sentiment(text);
    state.journal.push({ text, s, day: state.journal.length + 1 });
    Core.trace("Act", `Journal entry ${state.journal.length} scored ${s.score}.`);
    if ($("#jText")) $("#jText").value = "";
    drawJournal();
  }
  function drawJournal() {
    const out = $("#jOut"); if (!out) return;
    if (!state.journal.length) { out.innerHTML = `<p class="hint">No entries yet.</p>`; return; }
    const rows = state.journal.map((e) => `<div class="bar"><span>Day ${e.day}: ${esc(e.text.slice(0, 28))}${e.text.length > 28 ? "..." : ""}</span>
      <div class="track"><div class="fill ${e.s.score >= 0 ? "pos" : "neg"}" style="width:${Math.abs(e.s.score) * 50}%;${e.s.score >= 0 ? "background:#2A9D8F" : "background:#E76F51;"}"></div><div class="mid"></div></div><span>${e.s.score}</span></div>`).join("");
    const last3 = state.journal.slice(-3).map((e) => e.s.score);
    // Worrying trend: over the last three entries mood never goes up and ends lower than it started
    // (for example +1, -1, -1), so a drop that stays low is caught as well as a steady fall.
    const falling = last3.length === 3 && last3[1] <= last3[0] && last3[2] <= last3[1] && last3[2] < last3[0];
    const avg = state.journal.reduce((a, e) => a + e.s.score, 0) / state.journal.length;
    out.innerHTML = `<div class="bars">${rows}</div><div class="result ${falling ? "amber" : "green"}">
      <p><b>Average mood score:</b> ${avg.toFixed(2)}. ${falling ? "Mood has dropped over the last three entries and not recovered - the agent suggests a new check-in and lets the care team know." : "No worrying trend found."}</p></div>`;
    if (falling) Core.trace("Check", "Falling mood trend: suggest repeat check-in.", "alert");
    Core.addReport("Mood journal", out.innerHTML);
  }

  /* ---------- 4. Risk forecast ---------- */
  function renderRisk(p) {
    urgentFirst(p);
    const f = (id, label, type) => {
      if (type === "num") return h("div", {}, h("label", { for: "r_" + id }, label), h("input", { type: "number", id: "r_" + id, min: "0" }));
      return h("label", { class: "check" }, h("input", { type: "checkbox", id: "r_" + id }), label);
    };
    p.append(h("div", { class: "card" },
      h("h2", {}, "Risk of getting worse in the next 8 weeks"),
      h("p", { class: "hint" }, "An explainable model shows which answers push the risk up (red) or down (green). The numbers are a starting point for a conversation, not a diagnosis."),
      h("div", { class: "grid2" }, f("phq", "PHQ-9 (Patient Health Questionnaire) mood score, 0-27", "num"), f("gad", "GAD-7 (Generalised Anxiety Disorder questionnaire) anxiety score, 0-21", "num")),
      f("sleep", "Sleep problems most nights"), f("support", "Little support from family or friends"), f("previous", "Had a similar episode before"),
      f("activity", "Keeping up daily activity (work, walking, hobbies)"), f("selfhelp", "Using self-help or the journal"),
      h("div", { class: "row" }, h("button", { class: "btn3d", type: "button", onclick: runRisk }, "Estimate risk")),
      h("div", { id: "riskOut" })));
    $("#r_phq").value = state.phqRes ? state.phqRes.total : 0;
    $("#r_gad").value = state.gadRes ? state.gadRes.total : 0;
  }
  function runRisk() {
    const x = { phq: +$("#r_phq").value, gad: +$("#r_gad").value };
    ["sleep", "support", "previous", "activity", "selfhelp"].forEach((k) => (x[k] = $("#r_" + k).checked ? 1 : 0));
    Core.trace("Perceive", "Read 7 risk factors.");
    const r = M.riskModel(x); state.risk = r;
    const col = r.level === "High" ? "red" : r.level === "Moderate" ? "amber" : "green";
    const out = $("#riskOut");
    out.innerHTML = `<div class="result ${col}"><p><span class="pill ${col}">${r.level}</span> Estimated chance of getting worse: <b>${Math.round(r.probability * 100)}%</b></p>
      <p class="hint">How to read the bars: each bar is how much that answer moves the risk compared with a typical person on the waiting list.</p></div>`;
    out.append(Core.bars(r.contributions));
    Core.trace("Act", `Risk model: ${Math.round(r.probability * 100)}% (${r.level}).`);
    Core.trace("Explain", "Top reasons: " + r.contributions.slice().sort((a, b) => Math.abs(b.value) - Math.abs(a.value)).slice(0, 2).map((c) => c.label).join(" and ") + ".", "check");
    Core.addReport("Risk forecast", out.innerHTML);
  }

  /* ---------- 5. Care plan ---------- */
  function renderPlan(p) {
    urgentFirst(p);
    const card = h("div", { class: "card" }, h("h2", {}, "My care plan"));
    if (!state.phqRes) { card.append(h("p", {}, "Complete the check-in first so the agent can suggest a plan."), h("button", { class: "btn3d", type: "button", onclick: () => Core.open("checkin") }, "Go to check-in")); p.append(card); return; }
    const care = M.steppedCare(state.phqRes, state.gadRes, state.impact);
    const tips = {
      "Step 1": ["Keep a mood journal for two weeks", "Try a daily 20-minute walk", "Repeat the check-in in 2-4 weeks"],
      "Step 2": ["Self-refer to NHS Talking Therapies (if not already referred)", "Start guided self-help while you wait", "Weekly check-in so changes are noticed early"],
      "Step 3": ["Book a GP review to talk through all options", "High-intensity therapy through NHS Talking Therapies", "Agree a safety plan with your clinician"],
      Urgent: ["Contact a crisis service now (see the help list)"],
    }[care.step];
    const riskTxt = state.risk ? `<p><b>Risk forecast:</b> ${Math.round(state.risk.probability * 100)}% (${state.risk.level}). ${state.risk.level !== "Low" ? "The agent suggests a shorter gap between check-ins." : ""}</p>` : "";
    const html = `<p><span class="pill ${care.colour}">${care.step}</span> ${esc(care.text)}</p>${riskTxt}<ol>${tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ol>`;
    card.append(h("div", { class: `result ${care.colour}`, html }));
    p.append(card);
    Core.trace("Plan", `Care plan built for ${care.step}.`, "check");
    Core.addReport("Care plan", html);
  }

  /* ---------- 6. Clinician summary ---------- */
  function renderClinician(p) {
    const card = h("div", { class: "card" }, h("h2", {}, "Clinician summary and record export"));
    if (!state.phqRes) { card.append(h("p", {}, "No check-in yet.")); p.append(card); return; }
    const care = M.steppedCare(state.phqRes, state.gadRes, state.impact);
    const html = `<table class="data"><tr><th>Item</th><th>Result</th></tr>
      <tr><td>PHQ-9 (Patient Health Questionnaire), low mood</td><td>${state.phqRes.total} (${state.phqRes.band})</td></tr>
      <tr><td>GAD-7 (Generalised Anxiety Disorder questionnaire), anxiety</td><td>${state.gadRes.total} (${state.gadRes.band})</td></tr>
      <tr><td>PHQ-9 question 9 (thoughts of self-harm)</td><td>${state.phqRes.item9}</td></tr>
      <tr><td>Functional impact</td><td>${esc(state.impact)}</td></tr>
      <tr><td>Risk forecast</td><td>${state.risk ? Math.round(state.risk.probability * 100) + "% (" + state.risk.level + ")" : "not run"}</td></tr>
      <tr><td>Journal entries</td><td>${state.journal.length}</td></tr>
      <tr><td>Suggested step</td><td>${care.step}</td></tr></table>`;
    card.append(h("div", { html }),
      h("div", { class: "row" }, h("button", { class: "btn3d alt", type: "button", onclick: () => {
        const blob = new Blob([JSON.stringify(M.toFHIR(state.phq, state.gad), null, 2)], { type: "application/json" });
        const a = h("a", { href: URL.createObjectURL(blob), download: "MindBridge_QuestionnaireResponse.json" }); document.body.append(a); a.click(); a.remove();
        Core.trace("Act", "FHIR QuestionnaireResponse exported for the clinical record.", "check");
      } }, "Download FHIR record (JSON)")));
    p.append(card);
    Core.addReport("Clinician summary", html);
  }

  /* ---------- 7. ROI ---------- */
  function renderROI(p) {
    Core.roi(p, {
      intro: "Example: one NHS Talking Therapies service with 10,000 referrals a year. Change the numbers to match your service.",
      fields: [
        { id: "setup", label: "Set-up cost (build, safety case, integration) £", value: 120000 },
        { id: "running", label: "Running cost per year £", value: 60000 },
        { id: "referrals", label: "Referrals per year", value: 10000 },
        { id: "mins", label: "Clinician minutes saved per referral", value: 20 },
        { id: "rate", label: "Clinician cost per minute £", value: 0.75 },
        { id: "dropout", label: "Drop-outs avoided per year", value: 500 },
        { id: "slot", label: "Cost of a wasted session £", value: 100 },
        { id: "crisis", label: "Crisis episodes avoided per year", value: 50 },
        { id: "crisisCost", label: "Cost per crisis episode £", value: 1000 },
      ],
      compute: (v) => Core.roiModel(v.setup, v.running, v.referrals * v.mins * v.rate + v.dropout * v.slot + v.crisis * v.crisisCost),
      note: "Year 1 assumes 60% adoption. Benefits are cash-releasing only where staff time is re-used for more therapy sessions.",
    });
  }

  /* ---------- guided tour with example people ---------- */
  function setAnswers(phq, gad, impact) {
    state.phq.splice(0, 9, ...phq); state.gad.splice(0, 7, ...gad); state.impact = impact;
  }
  const tour = [
    { module: "checkin", title: "Meet Sam (example person)", text: "Sam is 34 and has been on the waiting list for six weeks. We have filled in Sam's answers. Press Next to let the agent score them.",
      action: () => { setAnswers([2, 2, 3, 2, 2, 2, 2, 2, 0], [2, 2, 2, 2, 2, 2, 2], "some"); Core.open("checkin"); } },
    { module: null, title: "The agent scores and suggests a step", text: "PHQ-9 is 17 (moderately severe) and GAD-7 is 14 (moderate). The safety gate is clear, so the agent suggests Step 3 (NICE treats 16 or more as more severe depression) and shows its reasons in the trace on the right.",
      action: () => runCheckin() },
    { module: "risk", title: "Explainable risk forecast", text: "Sam sleeps badly and has little support, but keeps active and uses self-help. Red bars push risk up, green bars push it down. Sam's estimated risk is about 44%.",
      action: () => { ["sleep", "support", "previous", "activity", "selfhelp"].forEach((k) => ($("#r_" + k).checked = true)); runRisk(); } },
    { module: "journal", title: "Mood journal spots a trend", text: "Mood drops over three notes and does not recover, so the agent suggests a new check-in and flags this for the care team.",
      action: () => { state.journal = []; ["Went for a walk with friends and felt calm and hopeful", "Tired after work, a bit low and stressed", "Felt alone and exhausted, worried about money and cried"].forEach((t) => addJournal(t)); } },
    { module: "plan", title: "Care plan", text: "The plan combines the step, the risk forecast and simple actions Sam can take while waiting." },
    { module: "talk", title: "Safety gate in action (Alex)", text: "Alex writes a message with crisis words. The agent stops the normal steps at once and shows urgent help. This is tested in every release.",
      action: () => { $("#talkText").value = "I can't go on like this, I feel like I want to die"; runTalk(); } },
    { module: "clinician", title: "Clinician summary", text: "Clinicians see a one-page summary and can download a FHIR record for the patient's notes. The agent never makes the final decision.",
      action: () => { setAnswers([2, 2, 3, 2, 2, 2, 2, 2, 0], [2, 2, 2, 2, 2, 2, 2], "some"); state.phqRes = M.scorePHQ9(state.phq); state.gadRes = M.scoreGAD7(state.gad); Core.open("clinician"); } },
    { module: "learn", title: "Learn while you wait (Dan)", text: "Press the 3D button for a course. Here we chose Depression recovery and opened Lesson 4: Dan's friend has not replied and Dan thinks 'he's sick of me'. The animated scene shows the thought, then Dan spots it as mind reading.",
      action: () => { window.MBLearn.pickTrack("depression"); window.MBLearn.openLesson(3); window.MBLearn.ui.sceneStep = 1; document.getElementById("sceneNext").click(); } },
    { module: "roi", title: "Return on investment", text: "Press 'Calculate ROI'. With the example numbers the service gets back about £2.17 for every £1 spent over three years (117% ROI).",
      action: () => $("#roiRun").click() },
  ];

  Core.init({
    modules: [
      { id: "checkin", icon: "📝", label: "Check-in", desc: "PHQ-9 and GAD-7 in plain English", render: renderCheckin },
      { id: "talk", icon: "💬", label: "Talk to the agent", desc: "Safety check and next step", render: renderTalk, color: "#2A9D8F" },
      { id: "journal", icon: "📔", label: "Mood journal", desc: "Spot changes early", render: renderJournal, color: "#6C5B9E" },
      { id: "risk", icon: "📈", label: "Risk forecast", desc: "Explainable model", render: renderRisk, color: "#B9770E" },
      { id: "plan", icon: "🧭", label: "Care plan", desc: "Stepped-care suggestion", render: renderPlan, color: "#1E8449" },
      { id: "clinician", icon: "🩺", label: "Clinician summary", desc: "One page and FHIR export", render: renderClinician, color: "#34495E" },
      { id: "nhanes", icon: "📊", label: "Symptom analysis (open data)", desc: "Compare symptoms with 5,000+ adults", render: (p) => { urgentFirst(p); window.MBNhanes.render(p, state); }, color: "#6A4C93" },
      { id: "learn", icon: "🎓", label: "Learn: depression and stress", desc: "3D story lessons, six weeks each", render: (p) => window.MBLearn.render(p), color: "#3B5BA5" },
      { id: "roi", icon: "💷", label: "ROI calculator", desc: "Costs and savings", render: renderROI, color: "#E76F51" },
    ],
    tour,
  });
  window.MindBridgeApp = { state, runCheckin, runRisk, runTalk, addJournal };
})();
