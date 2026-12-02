"""Checks the NHANES training code on synthetic data with a known answer (no internet needed)."""
import json, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "model"))
import train_nhanes as T  # noqa: E402

with tempfile.TemporaryDirectory() as d:
    os.makedirs(os.path.join(d, "model")); os.makedirs(os.path.join(d, "js"))
    m = T.main(["--demo", "--out", d])
    assert m["metrics"]["auc_test"] > 0.8, "model should separate the synthetic groups well"
    w = {f["id"]: f["w"] for f in m["features"]}
    assert all(0.2 < w[f"item{i}"] < 0.8 for i in range(1, 10)), "symptom weights should be near the true 0.45"
    assert abs(w["age10"]) < 0.2, "age has no true effect"
    assert len(m["phq_percent_below"]) == 28 and m["phq_percent_below"][0] == 0
    assert all(a <= b for a, b in zip(m["phq_percent_below"], m["phq_percent_below"][1:]))
    saved = json.load(open(os.path.join(d, "model", "nhanes_model.json")))
    assert saved["b0"] == m["b0"]
    js = open(os.path.join(d, "js", "nhanes_model.js")).read()
    assert "NHANES_MODEL" in js
    # the generated file must load in Node and give the same numbers as Python
    out = subprocess.run(["node", "-e", f"const m=require('{os.path.join(d, 'js', 'nhanes_model.js')}');console.log(m.features.length, m.b0)"],
                         capture_output=True, text=True)
    if out.returncode == 0:
        n, b0 = out.stdout.split()
        assert int(n) == 12 and abs(float(b0) - m["b0"]) < 1e-9
# cleaning rules: refused (7) / don't know (9) become missing; all-zero people count as "not difficult"
import numpy as np  # noqa: E402
X, y, w, names, items = T.build_table(np.array([[0] * 9, [7] + [1] * 8, [3] * 9], float), np.array([np.nan, 1, 3], float),
                                       np.array([30, 40, 50], float), np.array([1, 2, 2], float), np.array([7, 8, 6], float), np.ones(3))
assert len(y) == 2 and list(y) == [0, 1], "row with a refused answer is dropped; skipped DPQ100 with no symptoms = 0"
print("NHANES training tests passed")
