/* learn.js - the MindBridge "Learn" tool: scenario-based CBT lessons on an animated 3D stage.
 *
 * Flow: pick a track with a 3D button (Depression recovery / Stress management)
 *   -> six week cards that flip in 3D
 *   -> each lesson runs five stages: Scene -> Key ideas -> Quick check -> Practice -> Takeaways.
 * The scene is a CSS 3D stage: a tilted floor, a character whose face changes with mood,
 * a floating prop, a typed speech or thought bubble and a slowly turning "camera".
 * Progress is kept in this browser only (localStorage, wrapped in try/catch).
 * The scoring helpers at the bottom have no DOM code so they can be unit-tested in Node.
 */
(function (global) {
  "use strict";

  /* ---------- pure helpers (tested in Node) ---------- */
  /** Check a learner's order for a "sequence" exercise. Returns the number in the right place. */
  function checkSequence(order, correct) {
    let right = 0;
    order.forEach((t, i) => { if (t === correct[i]) right++; });
    return { right, total: correct.length, allRight: right === correct.length };
  }
  /** Score a "classify" exercise. answers maps item text -> chosen category. */
  function scoreClassify(items, answers) {
    const wrong = items.filter((it) => answers[it.t] !== it.a).map((it) => it.t);
    return { right: items.length - wrong.length, total: items.length, wrong };
  }
  /** Fisher-Yates shuffle with an optional seeded random (so tests are repeatable). */
  function shuffle(arr, rnd) {
    const a = arr.slice(); const r = rnd || Math.random;
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  /** Make sure a shuffled list is not already in the right order (otherwise the task is trivial). */
  function shuffledNotSorted(arr, rnd) {
    if (arr.length < 2) return arr.slice();
    let s = shuffle(arr, rnd), guard = 0;
    while (s.every((x, i) => x === arr[i]) && guard++ < 20) s = shuffle(arr, rnd);
    if (s.every((x, i) => x === arr[i])) s = arr.slice(1).concat(arr[0]);
    return s;
  }
  /** Turn a filled-in plan into plain text for download. */
  function planText(title, fields, chosen) {
    const lines = [title, "=".repeat(title.length), ""];
    fields.forEach((f) => {
      lines.push(f.label + ":");
      const picks = chosen[f.id] || [];
      lines.push(...(picks.length ? picks.map((p) => "  - " + p) : ["  - (nothing chosen yet)"]), "");
    });
    lines.push("If you feel unable to keep yourself safe: call 999, NHS 111 (mental health option) or Samaritans on 116 123.");
    return lines.join("\n");
  }
  const STAGES = ["Scene", "Key ideas", "Quick check", "Practice", "Takeaways"];

  const pure = { checkSequence, scoreClassify, shuffle, shuffledNotSorted, planText, STAGES };
  if (typeof module !== "undefined" && module.exports) { module.exports = pure; return; }

  /* ---------- browser part ---------- */
  const { h, esc } = global.Core;
  const L = global.MBLessons;
  const KEY = "mindbridge.learn.v1";

  function loadProgress() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function saveProgress(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* storage blocked: progress lives for this visit only */ } }
  const progress = loadProgress();
  const ui = { track: null, lesson: null, stage: 0, sceneStep: 0, typing: null };

  /* styles live with the tool so the shared stylesheet stays unchanged */
  function injectStyles() {
    if (document.getElementById("learnCss")) return;
    const css = `
.trackpick{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:18px;margin:14px 0}
.bigbtn{border:0;border-radius:18px;padding:22px 18px;color:#fff;cursor:pointer;text-align:left;font:inherit;
  background:linear-gradient(160deg,var(--b),color-mix(in srgb,var(--b) 70%,#000));
  box-shadow:0 10px 0 color-mix(in srgb,var(--b) 55%,#000),0 16px 28px rgba(0,0,0,.25);
  transform:perspective(700px) rotateX(10deg);transition:transform .15s,box-shadow .15s}
.bigbtn:hover{transform:perspective(700px) rotateX(0) translateY(-3px)}
.bigbtn:active,.bigbtn.on{transform:perspective(700px) translateY(8px);box-shadow:0 2px 0 color-mix(in srgb,var(--b) 55%,#000),0 4px 10px rgba(0,0,0,.25)}
.bigbtn .ico{font-size:2rem;display:block}.bigbtn strong{font-size:1.25rem;display:block;margin:6px 0}
.bigbtn small{opacity:.9;line-height:1.35;display:block}
.weeks{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px;margin-top:10px}
.flip{perspective:900px;height:150px;border:0;background:none;padding:0;cursor:pointer;font:inherit}
.flip .in{position:relative;width:100%;height:100%;transition:transform .6s;transform-style:preserve-3d}
.flip:hover .in,.flip:focus-visible .in{transform:rotateY(180deg)}
.flip .f,.flip .bk{position:absolute;inset:0;border-radius:14px;padding:12px;backface-visibility:hidden;color:#fff;
  display:flex;flex-direction:column;justify-content:center;box-shadow:0 8px 18px rgba(0,0,0,.2)}
.flip .f{background:linear-gradient(150deg,var(--b),color-mix(in srgb,var(--b) 65%,#000))}
.flip .bk{background:#fff;color:#222;border:3px solid var(--b);transform:rotateY(180deg)}
.flip .wk{font-size:.8rem;letter-spacing:.06em;text-transform:uppercase;opacity:.85}
.flip .done{position:absolute;top:8px;right:10px;background:#E9C46A;color:#3a2a00;border-radius:12px;padding:1px 8px;font-size:.75rem}
.stepper{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 12px}
.stepper span{padding:4px 10px;border-radius:12px;background:#e7ecf3;font-size:.8rem}
.stepper span.on{background:var(--b);color:#fff}.stepper span.ok{background:#d4efdf}
.stage3d{perspective:900px;height:300px;border-radius:16px;overflow:hidden;position:relative;
  background:linear-gradient(#dfe9f5,#f5f8fc 60%)}
.stage3d .world{position:absolute;inset:0;transform-style:preserve-3d;transition:transform 1.2s ease}
.stage3d .floor{position:absolute;left:-20%;right:-20%;bottom:-40px;height:220px;transform:rotateX(68deg);transform-origin:bottom;
  background:repeating-linear-gradient(90deg,rgba(0,0,0,.06) 0 2px,transparent 2px 48px),repeating-linear-gradient(0deg,rgba(0,0,0,.06) 0 2px,transparent 2px 48px),color-mix(in srgb,var(--b) 25%,#fff)}
.stage3d .actor{position:absolute;left:18%;bottom:34px;width:120px;transform:translateZ(40px);animation:bob 3s ease-in-out infinite}
.stage3d .shadow{position:absolute;left:calc(18% + 22px);bottom:26px;width:76px;height:16px;border-radius:50%;background:rgba(0,0,0,.18);filter:blur(2px)}
.stage3d .prop{position:absolute;left:44%;bottom:70px;font-size:3rem;transform:translateZ(80px);animation:spin 3s ease-in-out infinite alternate;filter:drop-shadow(0 8px 6px rgba(0,0,0,.25))}
.stage3d .bubble{position:absolute;right:4%;top:22px;width:46%;min-height:70px;background:#fff;border-radius:16px;padding:12px 14px;
  box-shadow:0 8px 20px rgba(0,0,0,.15);transform:translateZ(60px);font-size:.98rem;line-height:1.4}
.stage3d .bubble.think{border-radius:40px;background:#f4f0ff;font-style:italic}
.stage3d .bubble .who{display:block;font-size:.75rem;color:#555;font-style:normal;margin-bottom:3px}
.stage3d .bubble:after{content:"";position:absolute;left:-14px;bottom:18px;border:10px solid transparent;border-right-color:#fff}
.stage3d .bubble.think:after{border:0;width:14px;height:14px;border-radius:50%;background:#f4f0ff;left:-20px;bottom:6px}
.stage3d .moodtag{position:absolute;left:12px;top:12px;background:rgba(255,255,255,.85);border-radius:10px;padding:2px 10px;font-size:.8rem}
@keyframes bob{0%,100%{transform:translateZ(40px) translateY(0)}50%{transform:translateZ(40px) translateY(-6px)}}
@keyframes spin{from{transform:translateZ(80px) rotateY(-30deg) translateY(0)}to{transform:translateZ(80px) rotateY(30deg) translateY(-10px)}}
@keyframes pop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:scale(1)}}
.five{display:grid;grid-template-columns:1fr 1fr 1fr;grid-template-rows:auto auto auto;gap:10px;margin:12px 0;perspective:800px}
.five div{border-radius:12px;padding:10px;background:#fff;border:2px solid var(--b);opacity:0;animation:pop .5s forwards;font-size:.9rem}
.five div b{display:block;color:var(--b)}
.five .sit{grid-column:1/4;text-align:center}.five .mid{grid-column:2;grid-row:2;align-self:center;text-align:center;border-style:dashed;font-size:.8rem}
.opts button{display:block;width:100%;text-align:left;margin:6px 0}
.seqlist{display:grid;gap:8px;margin:10px 0}
.chip{display:inline-block;margin:4px;padding:6px 12px;border-radius:16px;border:2px solid var(--b);background:#fff;cursor:pointer;font:inherit}
.chip.on{background:var(--b);color:#fff}
.cls{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:8px;border-bottom:1px solid #e3e7ee}
.cls .t{flex:1 1 220px}.cls .chip{margin:0}
.cls.good{background:#eafaf1}.cls.bad{background:#fdecea}
.breath{width:170px;height:170px;margin:18px auto;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;
  background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--b) 50%,#fff),var(--b));box-shadow:0 14px 30px rgba(0,0,0,.25);transform:scale(.6)}
.crisisbar{margin-top:14px;font-size:.85rem;background:#fff4e5;border-left:4px solid #E76F51;padding:8px 10px;border-radius:6px}
@media (prefers-reduced-motion: reduce){.stage3d .actor,.stage3d .prop{animation:none}.stage3d .world,.flip .in{transition:none}}
`;
    document.head.append(h("style", { id: "learnCss", html: css }));
  }

  /* character drawn in SVG; eyebrows, mouth and colour change with mood */
  const MOODS = {
    low: { mouth: "M42 74 Q50 66 58 74", brow: "M36 48 L46 43 M64 48 L54 43", tone: "#8A9BB5", label: "Mood: low" },
    flat: { mouth: "M42 72 L58 72", brow: "M36 46 L46 46 M54 46 L64 46", tone: "#A7B4C8", label: "Mood: flat" },
    ok: { mouth: "M42 70 Q50 76 58 70", brow: "M36 45 L46 44 M54 44 L64 45", tone: "#7FB7A4", label: "Mood: a bit better" },
    good: { mouth: "M40 68 Q50 80 60 68", brow: "M36 43 L46 41 M54 41 L64 43", tone: "#E9C46A", label: "Mood: better" },
  };
  function actorSvg(mood, color) {
    const m = MOODS[mood] || MOODS.flat;
    return `<svg viewBox="0 0 100 190" width="120" height="228" aria-hidden="true">
      <rect x="22" y="96" width="56" height="70" rx="22" fill="${color}"/>
      <rect x="30" y="160" width="14" height="28" rx="6" fill="#333"/><rect x="56" y="160" width="14" height="28" rx="6" fill="#333"/>
      <circle cx="50" cy="58" r="34" fill="#F2C9A0" stroke="${m.tone}" stroke-width="4"/>
      <path d="M18 50 Q50 10 82 50 Q70 30 50 30 Q30 30 18 50" fill="#4a3426"/>
      <circle cx="40" cy="56" r="4" fill="#222"/><circle cx="60" cy="56" r="4" fill="#222"/>
      <path d="${m.brow}" stroke="#4a3426" stroke-width="3" stroke-linecap="round"/>
      <path d="${m.mouth}" stroke="#7a3b2e" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    </svg>`;
  }

  function crisisBar() {
    return h("div", { class: "crisisbar", html: "<b>Need help now?</b> Call 999 in an emergency, NHS 111 (choose the mental health option), Samaritans on 116 123, or text SHOUT to 85258. These lessons are self-help learning, not treatment." });
  }

  /* ---------- screens ---------- */
  function render(p) {
    injectStyles();
    p.append(h("div", { class: "card" },
      h("h2", {}, "Learn: scenario-based lessons"),
      h("p", {}, "Choose a course. Each one has six short lessons with an animated story, a quick check and a practice exercise. It takes about 10 minutes per lesson."),
      h("div", { class: "trackpick", id: "trackPick" },
        ...Object.values(L.TRACKS).map((t) => h("button", { class: "bigbtn" + (ui.track === t.id ? " on" : ""), type: "button", id: "track_" + t.id, style: `--b:${t.color}`,
          onclick: () => pickTrack(t.id) },
          h("span", { class: "ico", "aria-hidden": "true" }, t.icon), h("strong", {}, t.title), h("small", {}, t.intro)))),
      h("div", { id: "learnBody" })));
    if (ui.track) pickTrack(ui.track, true);
  }

  function pickTrack(id, quiet) {
    ui.track = id; ui.lesson = null;
    document.querySelectorAll("#trackPick .bigbtn").forEach((b) => b.classList.toggle("on", b.id === "track_" + id));
    const t = L.TRACKS[id];
    if (!quiet) global.Core.trace("Plan", `Learner chose the "${t.title}" course; showing its six lessons.`);
    const body = document.getElementById("learnBody"); body.innerHTML = "";
    const done = (progress[id] || []);
    body.append(h("h3", {}, `${t.title}: six lessons with ${t.character}`),
      h("p", { class: "hint" }, "Hover or tab to a card to flip it, then press it to start."),
      h("div", { class: "weeks" }, ...t.lessons.map((ls, i) => h("button", { class: "flip", type: "button", id: `wk_${id}_${i}`, style: `--b:${t.color}`,
        "aria-label": `Lesson ${ls.week}: ${ls.title}`, onclick: () => openLesson(i) },
        h("div", { class: "in" },
          h("div", { class: "f" }, done.includes(i) ? h("span", { class: "done" }, "✓ done") : "", h("span", { class: "wk" }, `Lesson ${ls.week}`), h("strong", {}, ls.title)),
          h("div", { class: "bk" }, h("span", { class: "wk" }, "You will learn"), h("strong", {}, ls.skill), h("small", {}, "Press to start ▶")))))));
    body.scrollIntoView && !quiet && body.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function openLesson(i) {
    ui.lesson = i; ui.stage = 0; ui.sceneStep = 0;
    const t = L.TRACKS[ui.track], ls = t.lessons[i];
    global.Core.trace("Act", `Started lesson ${ls.week} "${ls.title}" (${t.title}).`);
    drawLesson();
  }

  function drawLesson() {
    const t = L.TRACKS[ui.track], ls = t.lessons[ui.lesson];
    const body = document.getElementById("learnBody"); body.innerHTML = "";
    body.style.setProperty("--b", t.color);
    const stepper = h("div", { class: "stepper", "aria-label": "Lesson stages" },
      ...STAGES.map((s, i) => h("span", { class: i === ui.stage ? "on" : i < ui.stage ? "ok" : "" }, `${i + 1}. ${s}`)));
    const box = h("div", { id: "stageBox" });
    const nav = h("div", { class: "row" },
      h("button", { class: "btn3d", type: "button", id: "allLessons", onclick: () => pickTrack(ui.track, true) }, "◀ All lessons"),
      ui.stage > 0 ? h("button", { class: "btn3d", type: "button", id: "lessonBack", onclick: () => { ui.stage--; drawLesson(); } }, "Back") : "",
      ui.stage < STAGES.length - 1 ? h("button", { class: "btn3d gold", type: "button", id: "lessonNext", onclick: () => { ui.stage++; ui.sceneStep = 0; drawLesson(); } }, "Next stage ▶") : "");
    body.append(h("h3", {}, `Lesson ${ls.week}: ${ls.title}`), stepper, box, nav, crisisBar());
    [drawScene, drawIdea, drawCheck, drawPractice, drawTakeaways][ui.stage](box, t, ls);
  }

  /* stage 1: the animated 3D scene */
  function drawScene(box, t, ls) {
    const stage = h("div", { class: "stage3d", role: "img", "aria-label": `Animated scene with ${t.character}` });
    const world = h("div", { class: "world" });
    world.append(h("div", { class: "floor" }), h("div", { class: "shadow" }), h("div", { class: "actor", id: "actor" }), h("div", { class: "prop", id: "prop" }),
      h("div", { class: "bubble", id: "bubble", "aria-live": "polite" }), h("div", { class: "moodtag", id: "moodtag" }));
    stage.append(world);
    const ctrl = h("div", { class: "row" },
      h("button", { class: "btn3d", type: "button", id: "scenePrev", onclick: () => sceneGo(-1) }, "◀"),
      h("span", { id: "sceneCount", class: "hint" }),
      h("button", { class: "btn3d", type: "button", id: "sceneNext", onclick: () => sceneGo(1) }, "▶ Next line"));
    box.append(h("p", {}, `Watch what happens to ${t.character}. Press ▶ to move the story on.`), stage, ctrl);
    function show() {
      const s = ls.scene[ui.sceneStep];
      world.style.transform = `rotateY(${s.cam || 0}deg)`;
      document.getElementById("actor").innerHTML = actorSvg(s.mood, t.color);
      document.getElementById("prop").textContent = s.prop || "";
      document.getElementById("moodtag").textContent = (MOODS[s.mood] || MOODS.flat).label;
      const b = document.getElementById("bubble");
      b.className = "bubble" + (s.think ? " think" : "");
      const text = s.say || s.think || "";
      b.innerHTML = `<span class="who">${esc(t.character)} ${s.think ? "thinks" : "says"}</span><span id="typed"></span>`;
      typeText(document.getElementById("typed"), text);
      document.getElementById("sceneCount").textContent = `${ui.sceneStep + 1} / ${ls.scene.length}`;
      if (ui.sceneStep === ls.scene.length - 1) global.Core.trace("Check", `Scene finished: ${t.character} moved from "${ls.scene[0].mood}" to "${s.mood}" mood.`, "check");
    }
    function sceneGo(d) { ui.sceneStep = Math.max(0, Math.min(ls.scene.length - 1, ui.sceneStep + d)); show(); }
    show();
  }
  function typeText(el, text) {
    clearInterval(ui.typing);
    const reduce = global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || global.navigator.webdriver) { el.textContent = text; return; }
    let i = 0;
    ui.typing = setInterval(() => { el.textContent = text.slice(0, ++i); if (i >= text.length) clearInterval(ui.typing); }, 18);
  }

  /* stage 2: key ideas, with the animated five areas map when the lesson has one */
  function drawIdea(box, t, ls) {
    box.append(h("p", {}, "Here are the main ideas behind the scene you just watched."), h("ul", {}, ...ls.idea.map((x) => h("li", {}, x))));
    if (ls.fiveAreas) {
      const f = ls.fiveAreas;
      box.append(h("h4", {}, `${t.character}'s five areas`),
        h("div", { class: "five", id: "fiveMap" },
          h("div", { class: "sit", style: "animation-delay:.1s" }, h("b", {}, "Situation"), f.situation),
          h("div", { style: "animation-delay:.5s" }, h("b", {}, "Thoughts"), f.thoughts),
          h("div", { class: "mid", style: "animation-delay:1.1s" }, "⇄ each area feeds the others ⇄"),
          h("div", { style: "animation-delay:.7s;grid-column:3;grid-row:2" }, h("b", {}, "Feelings"), f.feelings),
          h("div", { style: "animation-delay:.9s;grid-column:1;grid-row:3" }, h("b", {}, "Body"), f.body),
          h("div", { style: "animation-delay:1s;grid-column:3;grid-row:3" }, h("b", {}, "Actions"), f.actions)));
    }
  }

  /* stage 3: one question with instant feedback */
  function drawCheck(box, t, ls) {
    const fb = h("div", { id: "checkFb", "aria-live": "polite" });
    box.append(h("p", {}, h("b", {}, ls.check.q)),
      h("div", { class: "opts" }, ...ls.check.options.map((o, i) => h("button", { class: "btn3d", type: "button", id: "opt" + i, onclick: () => {
        fb.innerHTML = `<div class="result ${o.ok ? "green" : "amber"}"><b>${o.ok ? "Well done." : "Not quite."}</b> ${esc(o.why)}</div>`;
        global.Core.trace("Check", `Quick check answered ${o.ok ? "correctly" : "incorrectly"}.`, o.ok ? "check" : "");
      } }, o.t))), fb);
  }

  /* stage 4: the practice exercise */
  function drawPractice(box, t, ls) {
    const ex = ls.practice;
    box.append(h("p", {}, h("b", {}, ex.title)));
    ({ sequence: exSequence, classify: exClassify, choice: exChoice, breathing: exBreathing, plan: exPlan })[ex.type](box, ex, t, ls);
  }

  function exSequence(box, ex) {
    const pool = shuffledNotSorted(ex.items);
    const picked = [];
    const list = h("ol", { class: "seqlist", id: "seqPicked" });
    const btns = h("div", { class: "seqlist", id: "seqPool" });
    const fb = h("div", { id: "seqFb", "aria-live": "polite" });
    function draw() {
      list.innerHTML = ""; picked.forEach((x) => list.append(h("li", {}, x)));
      btns.innerHTML = "";
      pool.filter((x) => !picked.includes(x)).forEach((x) => btns.append(h("button", { class: "btn3d", type: "button", onclick: () => { picked.push(x); draw(); } }, x)));
      if (picked.length === ex.items.length) {
        const r = checkSequence(picked, ex.items);
        fb.innerHTML = r.allRight ? `<div class="result green"><b>All ${r.total} steps in the right order.</b></div>`
          : `<div class="result amber"><b>${r.right} of ${r.total} in the right place.</b> The right order is:<ol>${ex.items.map((x) => `<li>${esc(x)}</li>`).join("")}</ol></div>`;
        global.Core.trace("Check", `Ordering exercise: ${r.right}/${r.total} in place.`, r.allRight ? "check" : "");
        markDone();
      }
    }
    box.append(h("p", { class: "hint" }, "Press the steps in the order you would do them."), btns, h("h4", {}, "Your order"), list,
      h("button", { class: "btn3d", type: "button", onclick: () => { picked.length = 0; fb.innerHTML = ""; draw(); } }, "Start again"), fb);
    draw();
  }

  function exClassify(box, ex) {
    const answers = {};
    const rows = shuffle(ex.items).map((it) => {
      const row = h("div", { class: "cls", "data-t": it.t }, h("span", { class: "t" }, it.t));
      ex.categories.forEach((c) => row.append(h("button", { class: "chip", type: "button", onclick: (e) => {
        answers[it.t] = c; row.querySelectorAll(".chip").forEach((b) => b.classList.toggle("on", b === e.currentTarget));
      } }, c)));
      return row;
    });
    const fb = h("div", { id: "clsFb", "aria-live": "polite" });
    box.append(h("p", { class: "hint" }, "Choose a group for each one, then press Check."), ...rows,
      h("button", { class: "btn3d gold", type: "button", id: "clsCheck", onclick: () => {
        const r = scoreClassify(ex.items, answers);
        rows.forEach((row) => { const it = ex.items.find((x) => x.t === row.dataset.t); row.className = "cls " + (answers[it.t] === it.a ? "good" : "bad");
          if (answers[it.t] !== it.a && !row.querySelector(".ans")) row.append(h("small", { class: "ans" }, `→ ${it.a}`)); });
        fb.innerHTML = `<div class="result ${r.wrong.length ? "amber" : "green"}"><b>${r.right} of ${r.total} right.</b> ${r.wrong.length ? "The right group is shown next to the others." : "Great sorting."}</div>`;
        global.Core.trace("Check", `Sorting exercise: ${r.right}/${r.total} right.`, r.wrong.length ? "" : "check");
        markDone();
      } }, "Check"), fb);
  }

  function exChoice(box, ex) {
    const fb = h("div", { id: "choiceFb", "aria-live": "polite" });
    box.append(h("p", {}, ex.q), h("div", { class: "opts" }, ...ex.options.map((o) => h("button", { class: "btn3d", type: "button", onclick: () => {
      fb.innerHTML = `<div class="result ${o.ok ? "green" : "amber"}"><b>${o.ok ? "Yes." : "Not quite."}</b> ${esc(o.why)}</div>`;
      if (o.ok) markDone();
    } }, o.t))), fb);
  }

  function exBreathing(box, ex) {
    const circle = h("div", { class: "breath", id: "breathCircle", "aria-live": "polite" }, "Ready");
    const [inS, holdS, outS] = ex.pattern;
    let timer = null;
    function run() {
      clearTimeout(timer);
      const phases = [];
      for (let r = 0; r < ex.rounds; r++) phases.push(["Breathe in", inS, 1], ["Hold", holdS, 1], ["Breathe out", outS, 0.6]);
      let k = 0;
      (function next() {
        if (k >= phases.length || !document.body.contains(circle)) { circle.textContent = "Well done"; circle.style.transform = "scale(.75)"; markDone();
          global.Core.trace("Check", `Breathing practice finished (${ex.rounds} rounds of ${inS}-${holdS}-${outS}).`, "check"); return; }
        const [label, secs, scale] = phases[k++];
        circle.style.transition = `transform ${secs}s ease-in-out`; circle.style.transform = `scale(${scale})`;
        circle.textContent = `${label} (${secs})`;
        timer = setTimeout(next, secs * 1000);
      })();
    }
    box.append(h("p", { class: "hint" }, `Follow the circle: in for ${inS}, hold for ${holdS}, out for ${outS}. Stop if you feel dizzy.`), circle,
      h("button", { class: "btn3d gold", type: "button", id: "breathStart", onclick: run }, "Start breathing"));
  }

  function exPlan(box, ex, t) {
    const chosen = {};
    ex.fields.forEach((f) => {
      chosen[f.id] = [];
      box.append(h("h4", {}, f.label), h("div", {}, ...f.chips.map((c) => h("button", { class: "chip", type: "button", onclick: (e) => {
        const arr = chosen[f.id]; const i = arr.indexOf(c);
        if (i >= 0) arr.splice(i, 1); else arr.push(c);
        e.currentTarget.classList.toggle("on", i < 0);
      } }, c))));
    });
    box.append(h("div", { class: "row" }, h("button", { class: "btn3d gold", type: "button", id: "planSave", onclick: () => {
      const txt = planText(`My ${t.title.toLowerCase()} plan`, ex.fields, chosen);
      const a = h("a", { href: URL.createObjectURL(new Blob([txt], { type: "text/plain" })), download: `MindBridge_${t.id}_plan.txt` });
      document.body.append(a); a.click(); a.remove();
      global.Core.addReport && global.Core.addReport(`My ${t.title} plan`, `<pre>${esc(txt)}</pre>`);
      global.Core.trace("Act", "Learner saved a personal plan (downloaded as a text file; nothing sent anywhere).", "check");
      markDone();
    } }, "Save my plan")));
  }

  /* stage 5 */
  function drawTakeaways(box, t, ls) {
    markDone();
    box.append(h("div", { class: "result green" }, h("b", {}, "Lesson complete. Things to take away:"), h("ul", {}, ...ls.takeaways.map((x) => h("li", {}, x)))),
      ui.lesson < t.lessons.length - 1 ? h("button", { class: "btn3d gold", type: "button", id: "nextLesson", onclick: () => openLesson(ui.lesson + 1) }, `Next lesson: ${t.lessons[ui.lesson + 1].title} ▶`)
        : h("p", {}, h("b", {}, "You have finished the course. Keep using your plan, and talk to your GP or NHS Talking Therapies if things get harder.")));
  }

  function markDone() {
    const arr = progress[ui.track] || (progress[ui.track] = []);
    if (!arr.includes(ui.lesson)) { arr.push(ui.lesson); saveProgress(progress); }
  }

  global.MBLearn = Object.assign({ render, pickTrack, openLesson, ui }, pure);
})(typeof window !== "undefined" ? window : globalThis);
