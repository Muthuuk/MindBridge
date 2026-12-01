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
assert.strictEqual(M.crisisCheck("Feeling tired after work but okay", 0).stop, false);
// Stepped care
const phq = M.scorePHQ9([2,2,3,2,2,2,2,2,0]), gad = M.scoreGAD7([2,2,2,2,2,2,2]);
assert.strictEqual(M.steppedCare(phq, gad, "some").step, "Step 2");
assert.strictEqual(M.steppedCare(M.scorePHQ9([1,0,0,0,0,0,0,0,1]), gad, "some").step, "Urgent");
// Risk model reproduces the worked example in the paper (about 44%)
const r = M.riskModel({ phq: 17, gad: 14, sleep: 1, support: 1, previous: 1, activity: 1, selfhelp: 1 });
assert.ok(Math.abs(r.probability - 0.44) < 0.01, r.probability);
assert.strictEqual(r.contributions.find((c) => c.id === "phq").value, 1.02);
// Sentiment with negation
assert.ok(M.sentiment("I feel calm and hopeful").score > 0);
assert.ok(M.sentiment("not happy, very lonely and exhausted").score < 0);
// FHIR export
assert.strictEqual(M.toFHIR(Array(9).fill(0), Array(7).fill(0)).item.length, 16);

console.log("MindBridge: all model tests passed");
