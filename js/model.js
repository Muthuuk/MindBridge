/* model.js - MindBridge scoring, safety rules and explainable risk model.
 *
 * All functions are "pure" (no screen code) so they can be tested in Node:
 *   node tests/test_model.js
 *
 * IMPORTANT: research prototype only. The PHQ-9 and GAD-7 bands follow the published
 * cut-offs (Kroenke et al., 2001; Spitzer et al., 2006). The deterioration-risk weights are
 * illustrative starting values and must be re-fitted on local, consented data
 * (see model/train_model.py) before any clinical use.
 */
(function (global) {
  "use strict";

  const ANSWERS = ["Not at all", "Several days", "More than half the days", "Nearly every day"];

  // PHQ-9 and GAD-7 item wording (both instruments are free to use without permission).
  const PHQ9 = [
    "Little interest or pleasure in doing things",
    "Feeling down, depressed, or hopeless",
    "Trouble falling or staying asleep, or sleeping too much",
    "Feeling tired or having little energy",
    "Poor appetite or overeating",
    "Feeling bad about yourself - or that you are a failure or have let yourself or your family down",
    "Trouble concentrating on things, such as reading the newspaper or watching television",
    "Moving or speaking so slowly that other people could have noticed? Or the opposite - being so fidgety or restless that you have been moving around a lot more than usual",
    "Thoughts that you would be better off dead or of hurting yourself in some way",
  ];
  const GAD7 = [
    "Feeling nervous, anxious or on edge",
    "Not being able to stop or control worrying",
    "Worrying too much about different things",
    "Trouble relaxing",
    "Being so restless that it is hard to sit still",
    "Becoming easily annoyed or irritable",
    "Feeling afraid as if something awful might happen",
  ];

  const sum = (a) => a.reduce((x, y) => x + (Number(y) || 0), 0);

  /** PHQ-9 total and severity band (Kroenke et al., 2001). */
  function scorePHQ9(ans) {
    if (!Array.isArray(ans) || ans.length !== 9) throw new Error("PHQ-9 needs 9 answers");
    const total = sum(ans);
    const band = total >= 20 ? "Severe" : total >= 15 ? "Moderately severe" : total >= 10 ? "Moderate" : total >= 5 ? "Mild" : "Minimal";
    return { total, band, caseness: total >= 10, item9: Number(ans[8]) || 0 };
  }

  /** GAD-7 total and severity band (Spitzer et al., 2006). Caseness >= 8 as used in NHS Talking Therapies. */
  function scoreGAD7(ans) {
    if (!Array.isArray(ans) || ans.length !== 7) throw new Error("GAD-7 needs 7 answers");
    const total = sum(ans);
    const band = total >= 15 ? "Severe" : total >= 10 ? "Moderate" : total >= 5 ? "Mild" : "Minimal";
    return { total, band, caseness: total >= 8 };
  }

  /** Plain-language names and explanations of the two questionnaires, shown to patients
   *  wherever a score appears so that nobody sees "PHQ-9" without knowing what it means. */
  const INSTRUMENTS = {
    phq: {
      short: "PHQ-9", full: "Patient Health Questionnaire", plain: "Mood check", measures: "low mood (depression)",
      max: 27, items: 9,
      about: "It has 9 questions about how you have been feeling over the last 2 weeks, such as interest in doing things, sleep, energy, appetite and concentration. Each answer scores 0 (not at all) to 3 (nearly every day), giving a total from 0 to 27.",
      bands: "0-4 minimal, 5-9 mild, 10-14 moderate, 15-19 moderately severe, 20-27 severe",
    },
    gad: {
      short: "GAD-7", full: "Generalised Anxiety Disorder questionnaire", plain: "Anxiety check", measures: "anxiety and worry",
      max: 21, items: 7,
      about: "It has 7 questions about how you have been feeling over the last 2 weeks, such as feeling nervous, not being able to stop worrying, restlessness and irritability. Each answer scores 0 to 3, giving a total from 0 to 21.",
      bands: "0-4 minimal, 5-9 mild, 10-14 moderate, 15-21 severe",
    },
  };

  /** One plain sentence explaining a score to a patient, e.g. "Your mood score (PHQ-9, Patient Health
   *  Questionnaire) is 12 out of 27. This suggests moderate low mood (depression) over the past two weeks." */
  function explainScore(kind, res) {
    const i = INSTRUMENTS[kind];
    const word = kind === "phq" ? "mood" : "anxiety";
    const level = res.band.toLowerCase();
    return `Your ${word} score (${i.short}, ${i.full}) is ${res.total} out of ${i.max}. This suggests ${level} ${i.measures} over the past two weeks.`;
  }

  // Words and phrases that make the agent stop and show urgent help straight away.
  const CRISIS_PHRASES = [
    "kill myself", "end my life", "suicide", "suicidal", "want to die", "better off dead", "hurt myself",
    "self harm", "self-harm", "cutting myself", "overdose", "no reason to live", "can't go on", "cant go on", "end it all",
  ];

  /** Safety gate: returns {stop:true,...} if anything suggests risk. Errs on the side of caution. */
  function crisisCheck(text, item9) {
    const t = String(text || "").toLowerCase();
    const hits = CRISIS_PHRASES.filter((p) => t.includes(p));
    const stop = hits.length > 0 || (Number(item9) || 0) > 0;
    return {
      stop,
      reasons: [
        ...(Number(item9) > 0 ? ["PHQ-9 question 9 (thoughts of being better off dead or self-harm) was answered above 'Not at all'"] : []),
        ...hits.map((h) => `The words "${h}" were used`),
      ],
    };
  }

  const HELP_UK = [
    { name: "Emergency (life in danger)", how: "Call 999 or go to A&E" },
    { name: "NHS 111 (England)", how: "Call 111 and choose the mental health option" },
    { name: "Samaritans", how: "Call 116 123 (free, 24 hours)" },
    { name: "Shout", how: "Text SHOUT to 85258" },
  ];

  /** Stepped-care suggestion based on NICE stepped-care principles. A clinician makes the final decision. */
  function steppedCare(phq, gad, functioningImpact) {
    if (phq.item9 > 0) return { step: "Urgent", colour: "red", text: "Safety first: same-day contact with a clinician or crisis service. The usual pathway is paused." };
    if (phq.total >= 20 || gad.total >= 15 || functioningImpact === "severe")
      return { step: "Step 3", colour: "amber", text: "High-intensity psychological therapy (for example CBT) and a GP review to discuss all treatment options." };
    if (phq.caseness || gad.caseness)
      return { step: "Step 2", colour: "amber", text: "Low-intensity support through NHS Talking Therapies, such as guided self-help, with regular symptom checks." };
    return { step: "Step 1", colour: "green", text: "Self-help, wellbeing advice and a repeat check-in in two to four weeks." };
  }

  /* Explainable deterioration-risk model (logistic regression).
     Contribution of each feature = weight x (value - reference). Probability = logistic(b0 + sum of contributions).
     b0 is the log-odds for a "reference" person (PHQ-9 8.5, GAD-7 7, no other risk factors). */
  const RISK_MODEL = {
    b0: -2.2,
    features: [
      { id: "phq", label: "PHQ-9 total", w: 0.12, ref: 8.5 },
      { id: "gad", label: "GAD-7 total", w: 0.08, ref: 7 },
      { id: "sleep", label: "Sleep problems", w: 0.38, ref: 0 },
      { id: "support", label: "Low social support", w: 0.45, ref: 0 },
      { id: "previous", label: "Previous episode", w: 0.30, ref: 0 },
      { id: "activity", label: "Good daily activity", w: -0.40, ref: 0 },
      { id: "selfhelp", label: "Engaged with self-help", w: -0.35, ref: 0 },
    ],
  };

  function riskModel(x, model) {
    model = model || RISK_MODEL;
    const contributions = model.features.map((f) => ({ id: f.id, label: f.label, value: +(f.w * ((Number(x[f.id]) || 0) - f.ref)).toFixed(2) }));
    const logit = model.b0 + contributions.reduce((a, c) => a + c.value, 0);
    const p = 1 / (1 + Math.exp(-logit));
    const level = p >= 0.5 ? "High" : p >= 0.25 ? "Moderate" : "Low";
    return { probability: p, logit, level, contributions };
  }

  // Small plain-English lexicon for the mood journal (no data leaves the browser).
  const POS = ["good", "better", "calm", "happy", "hopeful", "proud", "relaxed", "rested", "grateful", "enjoyed", "laughed", "walk", "friends", "progress", "slept well", "okay", "ok"];
  const NEG = ["sad", "low", "down", "anxious", "worried", "panic", "tired", "exhausted", "alone", "lonely", "angry", "stressed", "hopeless", "worthless", "cry", "cried", "can't sleep", "cannot sleep", "awake", "overwhelmed", "scared"];
  const THEMES = {
    Sleep: ["sleep", "awake", "insomnia", "tired", "rested"],
    Work: ["work", "job", "boss", "deadline", "shift"],
    Relationships: ["partner", "family", "friend", "argument", "mum", "dad", "wife", "husband"],
    Money: ["money", "bills", "debt", "rent", "pay"],
    Loneliness: ["alone", "lonely", "isolated", "nobody"],
    Health: ["pain", "ill", "doctor", "medication", "hospital"],
  };
  const NEGATORS = ["not", "no", "never", "n't"];

  function sentiment(text) {
    const t = " " + String(text || "").toLowerCase().replace(/[^a-z' ]/g, " ") + " ";
    const words = t.trim().split(/\s+/);
    let pos = 0, neg = 0;
    const count = (list, sign) => list.forEach((w) => {
      let idx = t.indexOf(" " + w + " ");
      while (idx !== -1) {
        const before = t.slice(Math.max(0, idx - 12), idx);
        const flipped = NEGATORS.some((n) => before.includes(n + " ") || before.endsWith(n));
        if ((sign > 0) !== flipped) pos++; else neg++;
        idx = t.indexOf(" " + w + " ", idx + 1);
      }
    });
    count(POS, 1); count(NEG, -1);
    const score = pos + neg === 0 ? 0 : (pos - neg) / (pos + neg);
    const themes = Object.entries(THEMES).filter(([, ks]) => ks.some((k) => t.includes(k))).map(([k]) => k);
    return { score: +score.toFixed(2), positive: pos, negative: neg, words: words.length, themes };
  }

  /** FHIR-style QuestionnaireResponse so results can be passed to a clinical record. */
  function toFHIR(phqAns, gadAns, when) {
    const item = (prefix, texts, ans) => texts.map((q, i) => ({ linkId: `${prefix}-${i + 1}`, text: q, answer: [{ valueInteger: Number(ans[i]) || 0 }] }));
    return {
      resourceType: "QuestionnaireResponse", status: "completed", authored: when || new Date().toISOString(),
      questionnaire: "PHQ-9 and GAD-7", item: [...item("phq9", PHQ9, phqAns), ...item("gad7", GAD7, gadAns)],
    };
  }

  const api = { ANSWERS, PHQ9, GAD7, INSTRUMENTS, explainScore, scorePHQ9, scoreGAD7, crisisCheck, HELP_UK, steppedCare, RISK_MODEL, riskModel, sentiment, toFHIR };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.MBModel = api;
})(typeof window !== "undefined" ? window : globalThis);
