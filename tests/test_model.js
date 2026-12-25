/* Unit tests for the MindBridge rules and models. Run: node tests/test_model.js */
const assert = require("assert");
const M = require("../js/model.js");
// PHQ-9 bands (Kroenke et al., 2001)
assert.strictEqual(M.scorePHQ9([2,2,3,2,2,2,2,2,0]).total, 17);
assert.strictEqual(M.scorePHQ9([2,2,3,2,2,2,2,2,0]).band, "Moderately severe");
assert.strictEqual(M.scorePHQ9([1,1,1,1,1,0,0,0,0]).band, "Mild");
assert.strictEqual(M.scorePHQ9([3,3,3,3,3,3,2,0,0]).band, "Severe");
assert.throws(() => M.scorePHQ9([1,2]));
// GAD-7 bands and caseness >= 8
assert.strictEqual(M.scoreGAD7([2,2,2,2,2,2,2]).band, "Moderate");
assert.strictEqual(M.scoreGAD7([1,1,1,1,1,1,1]).caseness, false);
assert.strictEqual(M.scoreGAD7([2,1,1,1,1,1,1]).caseness, true);
// Safety gate must catch item 9 and crisis phrases (100% capture target)
assert.strictEqual(M.crisisCheck("", 1).stop, true);
["I want to die", "thinking about suicide", "I might hurt myself", "I can't go on", "planning an overdose", "self-harm again"]
  .forEach((t) => assert.strictEqual(M.crisisCheck(t, 0).stop, true, t));
// Indirect warning signs missed by v1.0.0 (found in guideline-based testing, December 2026)
["Everyone would be better off without me", "I want to sleep and never wake up", "I don't want to be here anymore", "I don\u2019t want to be here any more",
  "I can\u2019t go on", "I cannot carry on", "I just want to go to sleep and not wake up", "They'd be better off if I was gone", "Nobody would miss me",
  "I'm a burden on my family", "I wish I was dead", "I wish I'd never been born", "there is no point in living", "Life isn't worth living", "I'm tired of living",
  "I want to end it all", "I've been cutting myself", "thinking of taking my own life", "I have nothing to live for", "I want the pain to stop", "SELF HARM", "I hope I don't wake up tomorrow",
  "I don't want to wake up", "I want to disappear and I feel suicidal", "I'd rather be dead", "I am thinking of killing myself",
  "What's the point of living", "There's no point anymore", "I can't take it any more", "I keep thinking about death", "I want to be gone", "I don't wanna be alive", "I can't see a future",
  "I feel like ending things", "I have taken too many tablets", "I might jump", "I feel like giving up on life", "I've written a note to my family", "goodbye everyone", "i wana die"]
  .forEach((t) => assert.strictEqual(M.crisisCheck(t, 0).stop, true, "missed: " + t));
// More phrases missed by v1.0.1 in a wider phrase test (December 2026)
["There's no reason for me to live", "I've started planning how to do it", "I wish I wasn't here", "I've written goodbye letters",
  "I'm thinking of taking all my tablets", "no real reason to be alive", "I wish I wasnt around any more"]
  .forEach((t) => assert.strictEqual(M.crisisCheck(t, 0).stop, true, "missed: " + t));
// Held-out phrases written after the first v1.0.2 change (caught 10 of 20 before these patterns were added)
["I don't think I can keep living like this", "Everyone would be happier if I were dead", "I've been looking up ways to die", "I feel like there's no way out",
  "I've given away my things", "I won't be around much longer", "Being dead would be easier", "I don't deserve to live", "I keep wishing I could just disappear", "I'm done with life"]
  .forEach((t) => assert.strictEqual(M.crisisCheck(t, 0).stop, true, "missed: " + t));
// Ordinary messages should still get the normal next step
["Feeling tired after work but okay", "I have been really worried about work and I can't sleep", "I never wake up on time for work", "I woke up early and went for a walk",
  "Work deadlines are killing me", "I don't want to go to the party", "My boss wants me to end the project", "I was dying of laughter", "I cut my hair", "I want to live near the sea",
  "I do not want to go on holiday", "I don't want to live in Leeds", "I took my tablets this morning", "I'm ending things with my boyfriend", "I can't keep going to the gym"]
  .forEach((t) => assert.strictEqual(M.crisisCheck(t, 0).stop, false, "false alarm: " + t));
// Stepped care
const phq = M.scorePHQ9([2,2,3,2,2,2,2,2,0]), gad = M.scoreGAD7([2,2,2,2,2,2,2]);
assert.strictEqual(M.steppedCare(phq, gad, "some").step, "Step 3"); // PHQ-9 of 17: "more severe" in NICE NG222 (16 or more)
assert.strictEqual(M.steppedCare(M.scorePHQ9([2,2,2,2,2,2,2,2,0]), gad, "some").step, "Step 3"); // exactly 16
assert.strictEqual(M.steppedCare(M.scorePHQ9([2,2,2,2,2,2,2,1,0]), gad, "some").step, "Step 2"); // 15
assert.strictEqual(M.steppedCare(M.scorePHQ9([1,0,0,0,0,0,0,0,1]), gad, "some").step, "Urgent");
// Risk model reproduces the worked example in the paper (about 44%)
const r = M.riskModel({ phq: 17, gad: 14, sleep: 1, support: 1, previous: 1, activity: 1, selfhelp: 1 });
assert.ok(Math.abs(r.probability - 0.44) < 0.01, r.probability);
assert.strictEqual(r.contributions.find((c) => c.id === "phq").value, 1.02);
// Symptom analysis (NHANES): explainable maths with a small hand-made model
const NH = require("../js/nhanes.js");
const fake = { b0: -2, item_labels: Array.from({ length: 9 }, (_, i) => "S" + (i + 1)), item_means: Array(9).fill(0.5),
  phq_percent_below: Array.from({ length: 28 }, (_, t) => Math.min(100, t * 4)),
  features: Array.from({ length: 9 }, (_, i) => ({ id: "item" + (i + 1), label: "S" + (i + 1), w: 0.3, ref: 0.5 }))
    .concat([{ id: "age10", label: "Age", w: 0, ref: 4.8 }, { id: "female", label: "Female", w: 0.2, ref: 0.52 }, { id: "sleepdev", label: "Sleep", w: 0.1, ref: 1 }]) };
const avg = NH.analyse(Array(9).fill(0.5), 48, "unstated", 8.5, fake);
assert.ok(Math.abs(avg.probability - 1 / (1 + Math.exp(2))) < 1e-9, "the average adult gets exactly the baseline");
const sam = NH.analyse([2, 2, 3, 2, 2, 2, 2, 2, 0], 34, "unstated", 5.5, fake);
assert.ok(sam.probability > avg.probability);
assert.strictEqual(sam.percentile, 68); // total 17 -> 17*4
assert.strictEqual(sam.standOut[0].label, "S3"); // sleep item scored 3, the biggest gap
assert.strictEqual(NH.inputs(Array(9).fill(0), 30, "female", 7.5, fake).female, 1);
assert.strictEqual(NH.percentile(40, fake), 100); // totals are capped at 27
const realModel = require("../js/nhanes_model.js");
if (realModel) { assert.strictEqual(realModel.features.length, 12); assert.strictEqual(realModel.phq_percent_below.length, 28); }
// Learn tool: lesson content is complete and every exercise can be scored
const { TRACKS } = require("../js/lessons.js");
const LX = require("../js/learn.js");
["depression", "stress"].forEach((k) => {
  const t = TRACKS[k];
  assert.strictEqual(t.lessons.length, 6, k);
  t.lessons.forEach((ls, i) => {
    assert.strictEqual(ls.week, i + 1);
    assert.ok(ls.scene.length >= 3 && ls.scene.every((s) => (s.say || s.think) && ["low", "flat", "ok", "good"].includes(s.mood)), ls.title);
    assert.strictEqual(ls.check.options.filter((o) => o.ok).length, 1, ls.title + " check needs exactly one right answer");
    const ex = ls.practice;
    assert.ok(["sequence", "classify", "choice", "breathing", "plan"].includes(ex.type), ex.type);
    if (ex.type === "classify") ex.items.forEach((it) => assert.ok(ex.categories.includes(it.a), it.t));
    if (ex.type === "choice") assert.strictEqual(ex.options.filter((o) => o.ok).length, 1);
    assert.ok(ls.takeaways.length >= 3);
  });
  assert.ok(t.lessons[0].fiveAreas, k + " lesson 1 needs a five areas map");
});
// scoring helpers
const seq = TRACKS.depression.lessons[0].practice.items;
assert.strictEqual(LX.checkSequence(seq, seq).allRight, true);
assert.strictEqual(LX.checkSequence(seq.slice().reverse(), seq).right, 1); // only the middle step stays in place
const cls = TRACKS.depression.lessons[3].practice.items;
const perfect = Object.fromEntries(cls.map((it) => [it.t, it.a]));
assert.strictEqual(LX.scoreClassify(cls, perfect).right, cls.length);
assert.strictEqual(LX.scoreClassify(cls, {}).wrong.length, cls.length);
let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
for (let n = 0; n < 50; n++) { const sh = LX.shuffledNotSorted(seq, rnd); assert.ok(!sh.every((x, i) => x === seq[i])); assert.deepStrictEqual(sh.slice().sort(), seq.slice().sort()); }
assert.ok(LX.planText("My plan", [{ id: "a", label: "Keep" }], { a: ["Walk"] }).includes("  - Walk"));
assert.ok(LX.planText("My plan", [{ id: "a", label: "Keep" }], {}).includes("116 123"));
// Sentiment with negation
assert.ok(M.sentiment("I feel calm and hopeful").score > 0);
assert.ok(M.sentiment("not happy, very lonely and exhausted").score < 0);
// FHIR export
assert.strictEqual(M.toFHIR(Array(9).fill(0), Array(7).fill(0)).item.length, 16);

console.log("MindBridge: all model tests passed");
// Plain-language explanations of the questionnaires (full names shown to patients)
assert.strictEqual(M.INSTRUMENTS.phq.full, "Patient Health Questionnaire");
assert.strictEqual(M.INSTRUMENTS.gad.full, "Generalised Anxiety Disorder questionnaire");
assert.strictEqual(M.explainScore("phq", M.scorePHQ9([2,1,1,1,1,1,1,1,0])),
  "Your mood score (PHQ-9, Patient Health Questionnaire) is 9 out of 27. This suggests mild low mood (depression) over the past two weeks.");
assert.ok(M.explainScore("gad", M.scoreGAD7([2,2,2,2,2,2,2])).includes("moderate anxiety and worry"));
