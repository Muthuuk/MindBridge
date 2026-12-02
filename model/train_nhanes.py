"""train_nhanes.py - learn MindBridge's symptom-analysis model from open NHANES data.

What it does
  1. Downloads three public files from the US CDC NHANES August 2021-August 2023 survey:
     DPQ_L (PHQ-9 depression questionnaire), DEMO_L (age, sex, survey weights) and SLQ_L (sleep hours).
  2. Cleans them: "refused" (7) and "don't know" (9) answers become missing; adults only.
  3. Trains an explainable logistic regression. The question it answers is:
        "Given this person's nine PHQ-9 symptom scores, age, sex and sleep,
         how likely is it that their symptoms make work, home life or getting on
         with people VERY or EXTREMELY difficult?"  (NHANES question DPQ100)
     Survey weights are used so the result reflects the US adult population.
  4. Tests the model on 30% of people it never saw (AUC and Brier score).
  5. Writes js/nhanes_model.js (read by the app) and model/nhanes_model.json (for papers and Colab).

The PHQ-9 crisis question (item 9) is still handled by MindBridge's fixed safety rule, never by this model.
Run:  python model/train_nhanes.py            (downloads real data; needs internet)
      python model/train_nhanes.py --demo     (synthetic data, used by the tests)
"""
import argparse
import io
import json
import math
import os
import sys
import urllib.request
from datetime import date

import numpy as np

BASE = "https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/2021/DataFiles/"
FILES = {"dpq": "DPQ_L.xpt", "demo": "DEMO_L.xpt", "slq": "SLQ_L.xpt"}
ITEMS = [f"DPQ0{i}0" for i in range(1, 10)]
ITEM_LABELS = [
    "Little interest or pleasure", "Feeling down or hopeless", "Sleep problems", "Tired or little energy",
    "Poor appetite or overeating", "Feeling bad about yourself", "Trouble concentrating",
    "Moving or speaking slowly, or restless", "Thoughts of being better off dead",
]
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


# ---------------------------------------------------------------- data
def download(name):
    """Fetch one NHANES transport (.xpt) file and return it as a pandas DataFrame."""
    import pandas as pd
    req = urllib.request.Request(BASE + name, headers={"User-Agent": "Mozilla/5.0 (MindBridge research; github.com/Muthuuk/MindBridge)"})
    with urllib.request.urlopen(req, timeout=120) as r:
        raw = r.read()
    if raw[:6] != b"HEADER":  # CDC sometimes returns an HTML error page instead of the file
        raise RuntimeError(f"{name}: did not receive an XPT file")
    return pd.read_sas(io.BytesIO(raw), format="xport")


def load_real():
    """Merge the three files on the person id (SEQN) and build the model table."""
    dpq, demo, slq = (download(FILES[k]) for k in ("dpq", "demo", "slq"))
    df = dpq.merge(demo[["SEQN", "RIAGENDR", "RIDAGEYR", "WTMEC2YR"]], on="SEQN", how="inner")
    df = df.merge(slq[["SEQN", "SLD012"]], on="SEQN", how="left")
    return build_table(
        items=df[ITEMS].to_numpy(dtype=float), difficulty=df["DPQ100"].to_numpy(dtype=float),
        age=df["RIDAGEYR"].to_numpy(dtype=float), sex=df["RIAGENDR"].to_numpy(dtype=float),
        sleep=df["SLD012"].to_numpy(dtype=float), weight=df["WTMEC2YR"].to_numpy(dtype=float),
    )


def build_table(items, difficulty, age, sex, sleep, weight):
    """Clean raw NHANES codes and return (X, y, w, feature names, item matrix)."""
    items = np.where(np.isin(items, [7, 9]), np.nan, items)           # refused / don't know
    difficulty = np.where(np.isin(difficulty, [7, 9]), np.nan, difficulty)
    all_zero = np.nansum(items, axis=1) == 0
    difficulty = np.where(np.isnan(difficulty) & all_zero, 0, difficulty)  # DPQ100 is skipped when every symptom is "not at all"
    sleep = np.where((sleep < 2) | (sleep > 14), np.nan, sleep)
    sleep = np.where(np.isnan(sleep), np.nanmedian(sleep), sleep)       # few missing; use the median
    keep = (~np.isnan(items).any(axis=1)) & (~np.isnan(difficulty)) & (age >= 18) & (weight > 0)
    items, difficulty, age, sex, sleep, weight = (a[keep] for a in (items, difficulty, age, sex, sleep, weight))
    X = np.column_stack([items, age / 10.0, (sex == 2).astype(float), np.abs(sleep - 7.5)])
    y = (difficulty >= 2).astype(float)  # 2 = very difficult, 3 = extremely difficult
    names = [f"item{i}" for i in range(1, 10)] + ["age10", "female", "sleepdev"]
    return X, y, weight / weight.mean(), names, items


def load_demo(n=6000, seed=1):
    """Synthetic data with a known answer, so the tests can check the training code without internet."""
    rng = np.random.default_rng(seed)
    severity = rng.gamma(1.2, 1.0, n)
    items = np.clip(np.round(rng.normal(severity[:, None] * 0.55, 0.6, (n, 9))), 0, 3)
    age = rng.uniform(18, 80, n)
    sex = rng.choice([1, 2], n)
    sleep = np.clip(rng.normal(7.3, 1.4, n), 3, 12)
    logit = -6.0 + 0.45 * items.sum(axis=1) + 0.3 * (sex == 2)
    difficulty = np.where(rng.random(n) < 1 / (1 + np.exp(-logit)), 2, 1).astype(float)
    return build_table(items, difficulty, age, sex, sleep, np.ones(n))


# ---------------------------------------------------------------- model
def fit_logistic(X, y, w, ridge=1.0, iters=50):
    """Weighted logistic regression by iteratively reweighted least squares, with a small ridge penalty."""
    Xb = np.column_stack([np.ones(len(X)), X])
    beta = np.zeros(Xb.shape[1])
    pen = np.eye(Xb.shape[1]) * ridge
    pen[0, 0] = 0  # do not shrink the intercept
    for _ in range(iters):
        p = 1 / (1 + np.exp(-(Xb @ beta)))
        s = w * p * (1 - p)
        grad = Xb.T @ (w * (y - p)) - pen @ beta
        hess = (Xb * s[:, None]).T @ Xb + pen
        step = np.linalg.solve(hess, grad)
        beta += step
        if np.max(np.abs(step)) < 1e-8:
            break
    return beta


def predict(beta, X):
    return 1 / (1 + np.exp(-(beta[0] + X @ beta[1:])))


def auc(y, p, w=None):
    """Area under the ROC curve: the chance a random 'yes' person scores higher than a random 'no' person."""
    w = np.ones(len(y)) if w is None else w
    order = np.argsort(p)
    y, w, p = y[order], w[order], p[order]
    pos_w = w * y
    neg_w = w * (1 - y)
    cum_neg = np.cumsum(neg_w) - neg_w / 2  # ties counted as half
    return float((pos_w * cum_neg).sum() / (pos_w.sum() * neg_w.sum()))


def train(X, y, w, names, items, source):
    rng = np.random.default_rng(42)
    test = rng.random(len(y)) < 0.30
    beta = fit_logistic(X[~test], y[~test], w[~test])
    p_test = predict(beta, X[test])
    metrics = {
        "n_total": int(len(y)), "n_train": int((~test).sum()), "n_test": int(test.sum()),
        "prevalence": round(float(np.average(y, weights=w)), 4),
        "auc_test": round(auc(y[test], p_test, w[test]), 3),
        "brier_test": round(float(np.average((p_test - y[test]) ** 2, weights=w[test])), 4),
    }
    # calibration: predicted vs observed in five groups of the test set
    cuts = np.quantile(p_test, [0.2, 0.4, 0.6, 0.8])
    grp = np.digitize(p_test, cuts)
    metrics["calibration"] = [
        {"predicted": round(float(np.average(p_test[grp == g], weights=w[test][grp == g])), 3),
         "observed": round(float(np.average(y[test][grp == g], weights=w[test][grp == g])), 3)}
        for g in range(5) if (grp == g).any()
    ]
    ref = np.average(X, axis=0, weights=w)  # the "average adult" each contribution is measured from
    labels = ITEM_LABELS + ["Age (per 10 years)", "Female", "Sleep away from 7-8 hours (per hour)"]
    features = [{"id": n, "label": l, "w": round(float(b), 4), "ref": round(float(r), 4)}
                for n, l, b, r in zip(names, labels, beta[1:], ref)]
    b_centred = float(beta[0] + beta[1:] @ ref)  # intercept for the average adult (matches MindBridge riskModel)

    totals = items.sum(axis=1)
    below = [round(float(np.average(totals < t, weights=w)) * 100, 1) for t in range(28)]
    item_means = [round(float(m), 3) for m in np.average(items, axis=0, weights=w)]
    return {
        "name": "NHANES symptom-impact model", "source": source, "trained": date.today().isoformat(),
        "target": "Symptoms make work, home or relationships very or extremely difficult (NHANES DPQ100 >= 2)",
        "b0": round(b_centred, 4), "features": features, "metrics": metrics,
        "phq_percent_below": below, "item_means": item_means, "item_labels": ITEM_LABELS,
    }


def write(model, root=ROOT):
    with open(os.path.join(root, "model", "nhanes_model.json"), "w") as f:
        json.dump(model, f, indent=2)
    js = ("/* nhanes_model.js - generated by model/train_nhanes.py. Do not edit by hand. */\n"
          "(function (g) { const m = " + json.dumps(model) + ";\n"
          "  if (typeof module !== \"undefined\" && module.exports) module.exports = m; g.NHANES_MODEL = m; })"
          "(typeof window !== \"undefined\" ? window : globalThis);\n")
    with open(os.path.join(root, "js", "nhanes_model.js"), "w") as f:
        f.write(js)


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--demo", action="store_true", help="use synthetic data (no internet)")
    ap.add_argument("--out", default=ROOT, help="folder containing model/ and js/")
    a = ap.parse_args(argv)
    if a.demo:
        data, source = load_demo(), "Synthetic demonstration data (not for clinical use)"
    else:
        data, source = load_real(), "CDC NHANES August 2021-August 2023 (DPQ_L, DEMO_L, SLQ_L), public use files"
    model = train(*data, source=source)
    write(model, a.out)
    m = model["metrics"]
    print(f"{source}\n  adults: {m['n_total']} (train {m['n_train']}, test {m['n_test']}), "
          f"serious difficulty: {m['prevalence']:.1%}\n  test AUC {m['auc_test']}, Brier {m['brier_test']}")
    for f in sorted(model["features"], key=lambda f: -abs(f["w"])):
        print(f"  {f['label']:<42} w={f['w']:+.3f}")
    return model


if __name__ == "__main__":
    sys.exit(0 if main() else 1)
