/* lessons.js - content for the MindBridge "Learn" tool (scenario-based CBT lessons).
 *
 * Two tracks, six lessons each. The depression track follows the week-by-week topic order of
 * NHS Talking Therapies psycho-educational courses such as the Leeds Mental Wellbeing Service
 * "Depression Recovery" course (sleep; doing more; rumination and problem solving; noticing
 * thoughts; challenging thoughts; keeping progress going). All wording, characters and scenarios
 * here are original. The stress track applies the same CBT skills to stress.
 *
 * Each lesson: scene (animated 3D story steps) -> idea (key points) -> check (one question)
 * -> practice (interactive exercise) -> takeaways.
 * Scene step fields: mood (low|flat|ok|good), say (speech) or think (thought bubble), prop (emoji), cam (camera turn in degrees)
 */
(function (global) {
  "use strict";

  const TRACKS = {
    depression: {
      id: "depression", title: "Depression recovery", icon: "🌧️➜🌤️", color: "#3B5BA5", character: "Dan",
      intro: "Follow Dan, 41, a bus driver whose mood has been low for months, through six short lessons. Each lesson teaches one CBT skill you can try yourself.",
      lessons: [
        {
          week: 1, title: "How depression works, and sleep", skill: "The five areas and sleep retraining",
          scene: [
            { mood: "low", prop: "🛏️", cam: -14, think: "Another night awake. I'll never feel normal again." },
            { mood: "low", prop: "📺", cam: -4, say: "I nap in the afternoon because I'm shattered, then I'm wide awake at 2 a.m." },
            { mood: "flat", prop: "🗒️", cam: 8, say: "So my thoughts, my body, my feelings and what I do are all feeding each other?" },
            { mood: "ok", prop: "⏰", cam: 14, say: "Same wake-up time every day, bed only when sleepy. I'll give it two weeks." },
          ],
          fiveAreas: { situation: "Off work after a back injury; money worries", thoughts: "\"I'm useless. It will never get better.\"", feelings: "Sad, hopeless, irritable", body: "Exhausted, poor sleep, heavy limbs", actions: "Naps, stays in, stops seeing friends" },
          idea: [
            "Depression is kept going by a loop between five areas: what is happening in your life, your thoughts, your emotions, your body and what you do.",
            "A change in any one area can start to change the others, which is why small, practical steps help.",
            "Sleep retraining links the bed with sleep again: go to bed only when sleepy, get up if you are not asleep after about 20 to 30 minutes, return when sleepy, and get up at the same time every day.",
          ],
          check: { q: "Dan has been lying awake for 40 minutes, getting frustrated. What does sleep retraining suggest?",
            options: [
              { t: "Stay in bed and keep trying harder to sleep", ok: false, why: "Trying harder usually adds frustration, which keeps the brain alert." },
              { t: "Get up, go to another room and do something calm in dim light, then return when sleepy", ok: true, why: "Right. This breaks the link between the bed and frustration." },
              { t: "Have a long nap tomorrow afternoon to catch up", ok: false, why: "Daytime naps reduce the body's drive to sleep at night." },
            ] },
          practice: { type: "sequence", title: "Put the sleep retraining steps in order", items: [
            "Go to bed only when you feel sleepy",
            "If not asleep after 20-30 minutes, get up and do something relaxing elsewhere",
            "Go back to bed when you feel sleepy again",
            "Repeat as often as needed through the night",
            "Get up at the same time every morning, however you slept",
          ] },
          takeaways: ["Use the five areas to map your own low mood", "Keep a fixed wake-up time", "Use the bed only for sleep", "Try a simple activity diary this week"],
        },
        {
          week: 2, title: "Doing more: behavioural activation", skill: "Breaking the avoidance cycle",
          scene: [
            { mood: "low", prop: "🛋️", cam: -12, think: "I'll go to football when I feel better." },
            { mood: "low", prop: "📉", cam: -2, say: "The less I do, the worse I feel - and the worse I feel, the less I do." },
            { mood: "flat", prop: "🪜", cam: 8, say: "Start with the easiest thing on my list: a ten-minute walk to the shop." },
            { mood: "ok", prop: "🚶", cam: 14, say: "I didn't feel like it, but I did it - and I felt a bit better afterwards." },
          ],
          idea: [
            "When we feel low we avoid things, which feels easier at first but leaves less of what gives us pleasure, achievement or connection, so mood drops further.",
            "Behavioural activation means planning activities and doing them whether or not you feel like it: action first, motivation follows.",
            "List routine tasks (washing, shopping), necessary tasks (bills, appointments) and pleasurable or valued activities, then rank them from easiest to hardest and start at the bottom.",
          ],
          check: { q: "Dan says he will start going out again \"when I feel motivated\". What does this lesson suggest?",
            options: [
              { t: "Wait - forcing it will make things worse", ok: false, why: "Waiting for motivation usually keeps the avoidance cycle going." },
              { t: "Plan one small, easy activity for a set time and do it even without motivation", ok: true, why: "Right. Doing comes first; feeling better tends to follow." },
              { t: "Plan a full week of hard tasks to catch up", ok: false, why: "Starting too big risks feeling overwhelmed. Build up gradually." },
            ] },
          practice: { type: "classify", title: "Sort Dan's activities", categories: ["Routine", "Necessary", "Pleasurable"], items: [
            { t: "Washing up after dinner", a: "Routine" }, { t: "Phoning the bank about a bill", a: "Necessary" },
            { t: "Watching his son play football", a: "Pleasurable" }, { t: "Doing the weekly food shop", a: "Routine" },
            { t: "Booking a GP appointment", a: "Necessary" }, { t: "Fishing with a friend", a: "Pleasurable" },
          ] },
          takeaways: ["Avoidance feels easier now but deepens low mood", "Mix routine, necessary and pleasurable activities", "Start small and plan when you will do it", "Notice your mood before and after"],
        },
        {
          week: 3, title: "Rumination and problem solving", skill: "Spotting rumination, solving problems, refocusing",
          scene: [
            { mood: "low", prop: "🌀", cam: -12, think: "Why did this happen to me? Why can't I cope? Why..." },
            { mood: "flat", prop: "⏳", cam: -3, say: "I've gone over the same question for an hour and I feel worse, not clearer." },
            { mood: "flat", prop: "📝", cam: 8, say: "The bills are a real problem I can act on. Let's list some options." },
            { mood: "ok", prop: "🍵", cam: 14, say: "For the rest, I bring my attention back: the warmth of the mug, the sounds outside." },
          ],
          idea: [
            "Rumination is going round and round the same unanswerable questions, such as \"why me?\". It feels like thinking things through but leaves you lower and no closer to an answer.",
            "If the worry is a practical problem you can act on, use problem solving: define the problem, list possible solutions, weigh pros and cons, choose one, plan the steps, do it and review.",
            "If there is nothing to act on, refocus: use your five senses to bring your attention back to what you are doing right now.",
          ],
          check: { q: "Which of these is rumination?",
            options: [
              { t: "\"I need to pay the gas bill by Friday - I could ring them about a payment plan.\"", ok: false, why: "This is practical problem solving." },
              { t: "\"Why am I always like this? What is wrong with me?\" for an hour", ok: true, why: "Right. Repeated 'why' questions with no answer are rumination." },
              { t: "Noticing the smell of coffee while making breakfast", ok: false, why: "This is refocusing on the present moment." },
            ] },
          practice: { type: "sequence", title: "Put the problem-solving steps in order", items: [
            "Define the problem clearly", "List as many possible solutions as you can", "Weigh up the pros and cons of each",
            "Choose one solution and plan the steps", "Carry out the plan", "Review how it went",
          ] },
          takeaways: ["Notice when thinking goes in circles", "Act on practical problems with a plan", "Refocus with your five senses", "Rumination is a habit you can interrupt"],
        },
        {
          week: 4, title: "Noticing negative thoughts", skill: "Automatic thoughts and thinking errors",
          scene: [
            { mood: "flat", prop: "📱", cam: -12, say: "My mate hasn't replied to my message." },
            { mood: "low", prop: "💭", cam: -3, think: "He's sick of me. Everyone is. I'm a burden." },
            { mood: "flat", prop: "🔍", cam: 8, say: "That thought popped up on its own - and I believed it straight away." },
            { mood: "ok", prop: "🏷️", cam: 14, say: "Mind reading and overgeneralising! He might just be busy at work." },
          ],
          idea: [
            "It is often not the event itself but what we think about it that shapes how we feel. The same unanswered message can bring worry, sadness or no reaction at all.",
            "Negative automatic thoughts pop up quickly, feel true and are usually about ourselves, the world or the future.",
            "Writing down the situation, the thought and the emotion (a three-column diary) helps you catch them. Common thinking errors include catastrophising, mind reading, all-or-nothing thinking, overgeneralising, discounting the positive and 'shoulds'.",
          ],
          check: { q: "\"I got one thing wrong at work, so I'm completely useless.\" Which thinking error is this?",
            options: [
              { t: "All-or-nothing thinking", ok: true, why: "Right. One mistake is turned into a total judgement." },
              { t: "Emotional reasoning", ok: false, why: "Emotional reasoning is 'I feel it, so it must be true'." },
              { t: "Personalising", ok: false, why: "Personalising is blaming yourself for things outside your control." },
            ] },
          practice: { type: "classify", title: "Match each thought to its thinking error", categories: ["Catastrophising", "Mind reading", "Shoulds", "Discounting the positive"], items: [
            { t: "\"If I miss this shift I'll lose my job and my home.\"", a: "Catastrophising" },
            { t: "\"They think I'm boring - I can tell.\"", a: "Mind reading" },
            { t: "\"I should be over this by now.\"", a: "Shoulds" },
            { t: "\"They only said well done to be polite.\"", a: "Discounting the positive" },
          ] },
          takeaways: ["Thoughts are not facts", "Catch thoughts with a three-column diary", "Name the thinking error", "Labelling a thought often loosens its grip"],
        },
        {
          week: 5, title: "Challenging negative thoughts", skill: "Weighing the evidence and finding a balanced thought",
          scene: [
            { mood: "low", prop: "🔥", cam: -12, think: "Hot thought: 'I'm a failure as a dad.' Mood: sad 80/100." },
            { mood: "flat", prop: "⚖️", cam: -3, say: "Evidence for: I missed his match last month. Evidence against: I've taken him to training every week this term." },
            { mood: "ok", prop: "🧑‍🤝‍🧑", cam: 8, say: "What would I tell a friend who thought this? That one missed match doesn't make him a failure." },
            { mood: "good", prop: "📈", cam: 14, say: "Balanced thought: 'I've had a hard year, but I'm there for my son most of the time.' Sad now 40/100." },
          ],
          idea: [
            "Pick the 'hot thought' - the one linked to the strongest emotion - and rate how much you believe it.",
            "Weigh the evidence for and against it like a fair judge. Helpful questions: What would I tell a friend? Is there anything I am ignoring? How might I see this in five years?",
            "Write a balanced alternative thought that fits all the evidence, then re-rate your mood. If the thought is about a real, practical problem, problem solving may help more than challenging.",
          ],
          check: { q: "Which is the best balanced thought for 'I'm a failure as a dad'?",
            options: [
              { t: "\"I'm the best dad in the world.\"", ok: false, why: "Swinging to an extreme positive is not believable or balanced." },
              { t: "\"I've had a hard year, but I'm there for my son most of the time and I can keep building on that.\"", ok: true, why: "Right. It fits the evidence on both sides." },
              { t: "\"It doesn't matter anyway.\"", ok: false, why: "Dismissing the issue is not the same as balancing it." },
            ] },
          practice: { type: "classify", title: "Evidence for or against Dan's hot thought ('I'm a failure as a dad')?", categories: ["Evidence for", "Evidence against"], items: [
            { t: "He missed one football match last month", a: "Evidence for" },
            { t: "He has driven his son to training every week this term", a: "Evidence against" },
            { t: "His son asked him to help with homework yesterday", a: "Evidence against" },
            { t: "He snapped at his son when he was exhausted", a: "Evidence for" },
            { t: "His son made him a birthday card saying 'best dad'", a: "Evidence against" },
          ] },
          takeaways: ["Challenge the hot thought", "Look at the evidence on both sides", "Aim for balanced, not falsely positive", "Re-rate your mood afterwards"],
        },
        {
          week: 6, title: "Keeping progress going", skill: "Maintenance plan and setback plan",
          scene: [
            { mood: "ok", prop: "🗺️", cam: -12, say: "Looking back at my five areas: I'm sleeping better, walking daily and seeing friends again." },
            { mood: "good", prop: "📋", cam: -3, say: "What helped most? A fixed wake-up time, the activity plan and the thought diary." },
            { mood: "flat", prop: "🌦️", cam: 8, think: "Winter is hard for me. What if I slip back?" },
            { mood: "good", prop: "🧭", cam: 14, say: "A setback isn't a failure - it's a signal to use my plan early and ask for support." },
          ],
          idea: [
            "Notice what has changed in your five areas and which techniques helped most.",
            "A maintaining-progress plan lists the things to keep doing, your early warning signs and who can support you.",
            "Setbacks are a normal part of recovery. Expect them, avoid catastrophising, and use them as a prompt to return to the skills that worked, before the old cycle sets in.",
          ],
          check: { q: "Dan's mood dips for a few days in November. What is the most helpful response?",
            options: [
              { t: "\"The course didn't work. I'm back to square one.\"", ok: false, why: "That is catastrophising about a normal setback." },
              { t: "Spot it early, return to the techniques that helped and contact his support person", ok: true, why: "Right. Acting early stops the cycle setting back in." },
              { t: "Ignore it and hope it passes", ok: false, why: "Ignoring early warning signs makes it harder to recover quickly." },
            ] },
          practice: { type: "plan", title: "Build your own maintaining-progress plan", fields: [
            { id: "keep", label: "Things that help that I will keep doing", chips: ["Fixed wake-up time", "Daily walk", "Activity plan", "Thought diary", "Seeing friends", "Problem solving"] },
            { id: "signs", label: "My early warning signs", chips: ["Sleeping badly", "Cancelling plans", "Staying in bed", "Going over things again and again", "Snapping at people"] },
            { id: "do", label: "What I will do if I notice them", chips: ["Restart my activity plan", "Use a thought diary", "Talk to someone I trust", "Contact my GP or Talking Therapies"] },
          ] },
          takeaways: ["Review your progress", "Keep doing what works", "Know your early warning signs", "Have a setback plan and use it early"],
        },
      ],
    },

    stress: {
      id: "stress", title: "Stress management", icon: "⚡➜🧘", color: "#2A9D8F", character: "Amira",
      intro: "Follow Amira, 29, a hospital nurse juggling long shifts and caring for her mum, through six short lessons using the same CBT skills for stress.",
      lessons: [
        {
          week: 1, title: "Understanding stress", skill: "The stress response and the five areas",
          scene: [
            { mood: "flat", prop: "🏥", cam: -12, say: "Twelve-hour shift, then straight to Mum's. My heart is racing and my shoulders are like rocks." },
            { mood: "low", prop: "⚠️", cam: -3, think: "I can't keep this up. Something's going to go wrong." },
            { mood: "flat", prop: "🧠", cam: 8, say: "So that racing heart is my body's alarm system - useful in danger, exhausting when it never switches off." },
            { mood: "ok", prop: "🗒️", cam: 14, say: "Mapping my five areas shows where I can start: my body and my evenings." },
          ],
          fiveAreas: { situation: "Long shifts and caring for her mum", thoughts: "\"I can't cope. Something will go wrong.\"", feelings: "Anxious, tense, guilty", body: "Racing heart, tight shoulders, headaches", actions: "Skips breaks, stays up late, cancels exercise" },
          idea: [
            "Stress is the body's alarm system (the 'fight or flight' response). It helps in short bursts but wears us down when it is switched on for weeks.",
            "Like low mood, stress runs through the five areas: pressures, thoughts, feelings, body and actions all feed each other.",
            "Spotting your own stress signs early - tight muscles, poor sleep, irritability - gives you the chance to act before you burn out.",
          ],
          check: { q: "Why does Amira's heart race before a busy shift?",
            options: [
              { t: "It means she has a serious heart problem", ok: false, why: "A racing heart under pressure is a normal stress response. (Chest pain or fainting needs medical advice.)" },
              { t: "Her body's alarm system is preparing her for action", ok: true, why: "Right. Adrenaline speeds the heart to prepare the body." },
              { t: "She is not trying hard enough to stay calm", ok: false, why: "The stress response is automatic, not a lack of effort." },
            ] },
          practice: { type: "classify", title: "Sort Amira's stress signs into the five areas", categories: ["Thoughts", "Feelings", "Body", "Actions"], items: [
            { t: "\"I'll let everyone down\"", a: "Thoughts" }, { t: "Tight shoulders and headaches", a: "Body" },
            { t: "Feeling guilty and tense", a: "Feelings" }, { t: "Skipping lunch breaks", a: "Actions" },
            { t: "Racing heart", a: "Body" }, { t: "Snapping at her sister", a: "Actions" },
          ] },
          takeaways: ["Stress is an alarm system, not a weakness", "Map your stress in five areas", "Learn your early signs", "Small changes in any area help"],
        },
        {
          week: 2, title: "Calming the body", skill: "Slow breathing and muscle relaxation",
          scene: [
            { mood: "low", prop: "💨", cam: -12, say: "Before handover my breathing goes fast and shallow." },
            { mood: "flat", prop: "🫁", cam: -3, say: "Breathe in for 4... hold for 4... out slowly for 6." },
            { mood: "ok", prop: "💪", cam: 8, say: "Tense my shoulders for five seconds, then let them drop. Feel the difference." },
            { mood: "good", prop: "🌿", cam: 14, say: "Two minutes and my heart has slowed. I can do this in the staff room." },
          ],
          idea: [
            "Slow breathing, with a longer breath out than in, tells the body's alarm system it can stand down.",
            "Progressive muscle relaxation means tensing a muscle group for about five seconds, then releasing it and noticing the difference, working from feet to face.",
            "These skills work best with regular practice, so they are ready when you need them.",
          ],
          check: { q: "What makes slow breathing calming?",
            options: [
              { t: "Breathing in as deeply and quickly as possible", ok: false, why: "Fast, deep breaths can make you feel dizzy and more anxious." },
              { t: "A slow, steady rhythm with a longer breath out", ok: true, why: "Right. A long out-breath helps switch on the body's calming system." },
              { t: "Holding your breath for as long as you can", ok: false, why: "Long breath-holding is not relaxing and is not needed." },
            ] },
          practice: { type: "breathing", title: "Try three rounds of slow breathing", pattern: [4, 4, 6], rounds: 3 },
          takeaways: ["Longer breath out than in", "Tense and release muscle groups", "Practise daily, not just in a crisis", "Two minutes can make a difference"],
        },
        {
          week: 3, title: "Worry and problem solving", skill: "Worry time and practical problem solving",
          scene: [
            { mood: "low", prop: "🌀", cam: -12, think: "What if Mum falls while I'm at work? What if I make a mistake? What if..." },
            { mood: "flat", prop: "🕕", cam: -3, say: "I'll note each worry down and save it for my 15-minute worry time at 6 p.m." },
            { mood: "flat", prop: "📝", cam: 8, say: "Mum's safety is a real problem I can act on: ask about a falls alarm and a carer visit." },
            { mood: "ok", prop: "✅", cam: 14, say: "The 'what ifs' I can't act on, I let go and bring myself back to the present." },
          ],
          idea: [
            "Worry is a chain of 'what if?' thoughts about the future. Like rumination, it feels useful but rarely solves anything.",
            "Sort each worry: is it a practical problem I can act on now, or a hypothetical 'what if'? Use problem solving for the first, and let go or refocus for the second.",
            "'Worry time' - a set 15 to 20 minutes a day - helps postpone worries so they don't take over the whole day.",
          ],
          check: { q: "Which worry is best tackled with problem solving?",
            options: [
              { t: "\"What if something terrible happens one day?\"", ok: false, why: "This is hypothetical with no action to take: let it go or refocus." },
              { t: "\"Mum might fall while I'm at work - she has no way to call for help.\"", ok: true, why: "Right. This is a practical problem with clear options, such as a falls alarm." },
              { t: "\"What if people think I'm not coping?\"", ok: false, why: "This is mind reading; challenge the thought instead." },
            ] },
          practice: { type: "classify", title: "Practical problem or hypothetical worry?", categories: ["Practical problem", "Hypothetical worry"], items: [
            { t: "My rota clashes with Mum's hospital appointment", a: "Practical problem" },
            { t: "What if I get ill and can't work ever again?", a: "Hypothetical worry" },
            { t: "The car's MOT runs out next week", a: "Practical problem" },
            { t: "What if everyone at work secretly thinks I'm useless?", a: "Hypothetical worry" },
            { t: "I haven't eaten a proper lunch all week", a: "Practical problem" },
          ] },
          takeaways: ["Sort worries: practical or hypothetical", "Problem-solve the practical ones", "Postpone the rest to worry time", "Refocus on the present"],
        },
        {
          week: 4, title: "Stressful thinking", skill: "Catching and balancing stress thoughts",
          scene: [
            { mood: "flat", prop: "📧", cam: -12, say: "The ward manager wants to see me tomorrow." },
            { mood: "low", prop: "💭", cam: -3, think: "I'm in trouble. I'll lose my job." },
            { mood: "flat", prop: "🔍", cam: 8, say: "That's catastrophising - jumping to the worst case with no evidence." },
            { mood: "ok", prop: "⚖️", cam: 14, say: "Balanced: 'Managers meet staff for lots of reasons. I'll find out tomorrow.'" },
          ],
          idea: [
            "Stress often comes with thinking errors: catastrophising (expecting the worst), 'shoulds' (I should do everything perfectly) and mind reading.",
            "Catch the thought, name the thinking error, then ask: what is the evidence? What is most likely? What would I say to a colleague?",
            "A balanced thought does not pretend everything is fine; it fits the facts and lowers the alarm.",
          ],
          check: { q: "\"I should be able to do every shift and care for Mum without help.\" Which thinking error is this?",
            options: [
              { t: "Shoulds and musts", ok: true, why: "Right. Rigid 'shoulds' set impossible standards and add pressure." },
              { t: "Mind reading", ok: false, why: "Mind reading is assuming what others think." },
              { t: "Discounting the positive", ok: false, why: "That means dismissing good things that happen." },
            ] },
          practice: { type: "choice", title: "Choose the most balanced thought", q: "Hot thought: 'If I make one mistake on shift, I'm a terrible nurse.'", options: [
            { t: "\"I never make mistakes.\"", ok: false, why: "Not realistic - everyone makes mistakes." },
            { t: "\"Everyone makes mistakes sometimes; I check my work and learn from errors, which is what good nurses do.\"", ok: true, why: "Balanced and fits the evidence." },
            { t: "\"Nursing doesn't matter anyway.\"", ok: false, why: "Dismissive, not balanced." },
          ] },
          takeaways: ["Catch stress thoughts early", "Name the thinking error", "Check the evidence", "Choose a balanced, realistic thought"],
        },
        {
          week: 5, title: "Balance, sleep and saying no", skill: "Balancing demands and recharge time",
          scene: [
            { mood: "low", prop: "🔋", cam: -12, say: "Work, Mum, shopping, extra shifts... there's nothing left for me." },
            { mood: "flat", prop: "📅", cam: -3, say: "Let me plan my week with some recharge time in it, not just duties." },
            { mood: "ok", prop: "🙅", cam: 8, say: "I can say: 'I can't do an extra shift this week, but I can help next month.'" },
            { mood: "good", prop: "😴", cam: 14, say: "Screens off at 10, same wake time, a swim on Saturday. I feel more like me." },
          ],
          idea: [
            "Stress builds when demands outweigh our resources. We can lower demands (prioritise, delegate, say no) and boost resources (sleep, food, exercise, people).",
            "Plan recharge activities into your week, just as you would plan duties - they are not a luxury.",
            "Assertive 'no' statements are honest and polite: acknowledge the request, say no clearly and, if you wish, offer an alternative.",
          ],
          check: { q: "Which is an assertive way for Amira to turn down an extra shift?",
            options: [
              { t: "Agree, then feel resentful all week", ok: false, why: "That is passive, and adds stress." },
              { t: "\"I can't do an extra shift this week, but I could help next month.\"", ok: true, why: "Right. Clear, honest and polite." },
              { t: "\"Stop asking me - you always do this!\"", ok: false, why: "That is aggressive and may damage the relationship." },
            ] },
          practice: { type: "classify", title: "Does it drain or recharge Amira?", categories: ["Drains", "Recharges"], items: [
            { t: "Taking a proper lunch break", a: "Recharges" }, { t: "Scrolling the news in bed at midnight", a: "Drains" },
            { t: "A swim with a friend", a: "Recharges" }, { t: "Saying yes to every extra shift", a: "Drains" },
            { t: "A regular wake-up time", a: "Recharges" }, { t: "Skipping meals to get more done", a: "Drains" },
          ] },
          takeaways: ["Balance demands and resources", "Schedule recharge time", "Protect your sleep", "Practise a polite, clear 'no'"],
        },
        {
          week: 6, title: "Your stress plan", skill: "Staying well and handling setbacks",
          scene: [
            { mood: "ok", prop: "🗺️", cam: -12, say: "My five areas look different: fewer headaches, better sleep, and I take my breaks." },
            { mood: "good", prop: "📋", cam: -3, say: "Breathing, worry time and saying no helped most." },
            { mood: "flat", prop: "🌩️", cam: 8, think: "Winter pressures are coming. What if it all builds up again?" },
            { mood: "good", prop: "🧭", cam: 14, say: "I'll watch for my early signs and use my plan straight away." },
          ],
          idea: [
            "Review which skills helped and keep them in your weekly routine.",
            "Know your early warning signs (for example tight shoulders, skipped breaks, poor sleep) and what you will do when you see them.",
            "Busy periods and setbacks are normal. Planning ahead and asking for support early stops stress building into burnout.",
          ],
          check: { q: "Amira notices she has skipped breaks all week and is sleeping badly. What should she do?",
            options: [
              { t: "Push through until her holiday", ok: false, why: "Waiting lets stress build up." },
              { t: "Treat these as early warning signs and restart her plan: breaks, breathing, sleep routine, support", ok: true, why: "Right. Early action keeps stress manageable." },
              { t: "Decide the techniques don't work", ok: false, why: "That is all-or-nothing thinking about a normal dip." },
            ] },
          practice: { type: "plan", title: "Build your own stress plan", fields: [
            { id: "keep", label: "Skills I will keep using", chips: ["Slow breathing", "Muscle relaxation", "Worry time", "Problem solving", "Balanced thoughts", "Saying no"] },
            { id: "signs", label: "My early warning signs", chips: ["Tight shoulders or headaches", "Skipping breaks or meals", "Poor sleep", "Snapping at people", "Constant 'what ifs'"] },
            { id: "do", label: "What I will do", chips: ["Restart my plan", "Book recharge time", "Talk to my manager", "Talk to someone I trust", "Contact my GP or Talking Therapies"] },
          ] },
          takeaways: ["Keep using the skills that work", "Know your early signs", "Plan for busy periods", "Ask for support early"],
        },
      ],
    },
  };

  const api = { TRACKS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.MBLessons = api;
})(typeof window !== "undefined" ? window : globalThis);
