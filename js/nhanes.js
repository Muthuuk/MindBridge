/* nhanes.js - MindBridge "Symptom analysis" tool, driven by a model learned from open NHANES data.
 *
 * It takes the nine PHQ-9 answers from the check-in (plus age, sex and sleep) and shows:
 *   1. how the total compares with US adults (percentile from NHANES 2021-2023),
 *   2. which symptoms stand out against the average adult,
 *   3. the estimated chance that the symptoms make daily life very or extremely difficult,
 *      with bars showing why (same explainable format as the risk tool).
 * Weights come from js/nhanes_model.js, written by model/train_nhanes.py (run automatically on GitHub).
 * Pure functions are exported for the Node tests; the screen code only runs in the browser.
 */
(function (global) {
  "use strict";

  /** Percentage of adults in the data who scored lower than this PHQ-9 total. */
  function percentile(total, model) {
    const t = Math.max(0, Math.min(27, Math.round(total)));
    return model.phq_percent_below[t];
  }
  /** Symptoms at least `gap` points above the average adult, largest first. */
  function standOut(answers, model, gap = 1.5) {
    return answers.map((v, i) => ({ i, label: model.item_labels[i], score: v, avg: model.item_means[i], diff: v - model.item_means[i] }))
      .filter((x) => x.diff >= gap).sort((a, b) => b.diff - a.diff);
  }
  /** Build the model inputs. sex: "female" | "male" | "unstated" (unstated uses the population average). */
  function inputs(answers, age, sex, sleepHours, model) {
    const x = {};
    answers.forEach((v, i) => (x["item" + (i + 1)] = v));
    x.age10 = age / 10;
    const femaleRef = model.features.find((f) => f.id === "female").ref;
    x.female = sex === "female" ? 1 : sex === "male" ? 0 : femaleRef;
    x.sleepdev = Math.abs(sleepHours - 7.5);
    return x;
  }
  /** Probability and per-feature contributions (logit = b0 + sum of w * (x - ref)). */
  function analyse(answers, age, sex, sleepHours, model) {
    const x = inputs(answers, age, sex, sleepHours, model);
    const contributions = model.features.map((f) => ({ id: f.id, label: f.label, value: +(f.w * (x[f.id] - f.ref)).toFixed(2) }));
    const logit = model.b0 + contributions.reduce((a, c) => a + c.value, 0);
    const probability = 1 / (1 + Math.exp(-logit));
    return { probability, contributions, percentile: percentile(answers.reduce((a, b) => a + b, 0), model), standOut: standOut(answers, model) };
  }

  const pure = { percentile, standOut, inputs, analyse };
  if (typeof module !== "undefined" && module.exports) { module.exports = pure; return; }

  /* ---------- browser screen ---------- */
  function render(p, state) {
    const { h, esc } = global.Core;
    const model = global.NHANES_MODEL;
    const card = h("div", { class: "card" }, h("h2", {}, "Symptom analysis (open data)"));
    p.append(card);
    if (!model) {
      card.append(h("p", {}, "The open-data model has not been trained yet. It is trained automatically on GitHub from the public CDC NHANES 2021-2023 survey and appears here after the next update."));
      return;
    }
    const demo = /Synthetic/.test(model.source);
    card.append(
      h("p", {}, `This tool compares the PHQ-9 answers from the check-in with ${model.metrics.n_total.toLocaleString()} adults in a large public health survey, and estimates how likely it is that these symptoms make daily life very hard.`),
      demo ? h("div", { class: "result amber" }, "Demonstration weights only: the real NHANES training has not run yet.") : "",
      h("div", { class: "grid2" },
        h("label", {}, "Age ", h("input", { id: "nh_age", type: "number", min: 18, max: 90, value: 34 })),
        h("label", {}, "Usual sleep (hours) ", h("input", { id: "nh_sleep", type: "number", min: 2, max: 14, step: 0.5, value: 5.5 }))),
      h("label", {}, "Sex ", (() => { const s = h("select", { id: "nh_sex" }, h("option", { value: "unstated" }, "Prefer not to say"), h("option", { value: "female" }, "Female"), h("option", { value: "male" }, "Male")); return s; })()),
      h("p", { class: "hint" }, state.phqRes ? `Using the PHQ-9 answers from the check-in (total ${state.phqRes.total}).` : "No check-in yet, so the example answers for Sam are used (total 17)."),
      h("div", { class: "row" }, h("button", { class: "btn3d gold", type: "button", id: "nh_run", onclick: run }, "Analyse symptoms")),
      h("div", { id: "nh_out" }),
      h("details", {}, h("summary", {}, "About this model"),
        h("p", { class: "hint", html: `Source: ${esc(model.source)}. Trained ${esc(model.trained)} on ${model.metrics.n_train.toLocaleString()} adults and tested on ${model.metrics.n_test.toLocaleString()} others. Test AUC ${model.metrics.auc_test} (1.0 = perfect, 0.5 = guessing); Brier score ${model.metrics.brier_test} (lower is better). Survey weights make results reflect US adults, so the model must be checked on UK patients before clinical use. The crisis question is always handled by the fixed safety rule, not by this model.` })));

    function run() {
      const answers = state.phqRes ? state.phq.slice() : [2, 2, 3, 2, 2, 2, 2, 2, 0];
      const age = +document.getElementById("nh_age").value || 34;
      const sleep = +document.getElementById("nh_sleep").value || 7.5;
      const sex = document.getElementById("nh_sex").value;
      global.Core.trace("Perceive", `Read 9 PHQ-9 answers, age ${age}, sleep ${sleep} h.`);
      const r = analyse(answers, age, sex, sleep, model);
      const pct = Math.round(r.probability * 100);
      const col = pct >= 50 ? "red" : pct >= 25 ? "amber" : "green";
      const out = document.getElementById("nh_out");
      const so = r.standOut.length ? r.standOut.map((x) => `<li><b>${esc(x.label)}</b>: ${x.score} of 3 (average adult ${x.avg.toFixed(1)})</li>`).join("") : "<li>No single symptom stands out strongly.</li>";
      out.innerHTML = `<div class="result ${col}">
        <p>A PHQ-9 total of <b>${answers.reduce((a, b) => a + b, 0)}</b> is higher than <b>${r.percentile}%</b> of adults in the survey.</p>
        <p>Estimated chance these symptoms make work, home or relationships <b>very or extremely difficult</b>: <b>${pct}%</b></p></div>
        <h4>Symptoms that stand out</h4><ul>${so}</ul>
        <p class="hint">Each bar shows how much an answer moves the estimate compared with the average adult in the survey.</p>`;
      out.append(global.Core.bars(r.contributions.filter((c) => Math.abs(c.value) >= 0.05)));
      global.Core.trace("Act", `Open-data model: ${pct}% chance of serious daily difficulty; PHQ-9 above ${r.percentile}% of adults.`);
      global.Core.trace("Explain", "Top reasons: " + r.contributions.slice().sort((a, b) => Math.abs(b.value) - Math.abs(a.value)).slice(0, 2).map((c) => c.label).join(" and ") + ".", "check");
      global.Core.addReport("Symptom analysis (NHANES)", out.innerHTML);
    }
  }

  global.MBNhanes = Object.assign({ render }, pure);
})(typeof window !== "undefined" ? window : globalThis);
