# Conversation-first pupil experience — founder requirement, 15 December 2026

## Priority and scope
The founder has reviewed the live prototype and says the UI is still too busy and homework-like. This is now the priority for Jamie's next frontend iteration and a coordinated lesson-controller improvement, ahead of adding more standalone demonstrations. Preserve all existing features, records, four profiles, curriculum, accessibility controls and safe assessment. Do not remove functionality to simplify the visible interface. The existing 56 activities, authored demonstrations and independent checks become tools the tutor introduces in conversation. Adult demo only; £0; no real pupils.

## Founder-approved visual reference and pupil-first design
The founder approved the interactive chat mockup shown in the preceding design discussion as exactly the intended experience. Treat [the reference layout](CONVERSATION-REFERENCE.svg) as a concrete visual target, not a second standalone app or a screenshot of working functionality. Use its layout hierarchy: compact tutor header, topic and goal progress; friendly rounded tutor/pupil chat bubbles; a diagram embedded in the explanation; one inline interactive exercise and a prominent "Send my answer"; one persistent message composer. Keep technical or adult information in separate screens. The illustration is a static reference; reuse working interactive components and actual checked responses in implementation.
Design for Year 7 pupils, not investors operating an admin dashboard: welcoming but age-appropriate (not childish), readable type, plain language, comfortable spacing, clear contrast, generous touch targets, restrained friendly colors, no overwhelming navigation or decorative distractions. Let the child concentrate on the tutor's current turn. Provide obvious return/resume, help and accessibility paths without covering the chat in controls. Support small phones, tablets and keyboard use. Preserve the existing adult demonstration entry and all features underneath. Show feedback and completion in the same conversational style. The founder approved the visual pattern, not a mandatory pixel-perfect color palette; accessibility takes priority. This is still synthetic adult-only evaluation, not approval for real pupil deployment.

## Pupil-facing design
- One central chat transcript with a persistent message composer and Send control. Tutor initiates each lesson. A compact lesson title, meaningful progress indicator and discreet back/exit control are sufficient during teaching. No dashboard, score table, diagnostics, modality grid, teacher controls or unrelated navigation competing with the active lesson.
- Reveal one relevant thing at a time: a short explanation, demonstration, question, or exercise embedded in the tutor's conversation. Only the current activity's essential controls are visible. Past turns remain readable, past exercise controls are non-interactive, and drafts/previous results are preserved without duplicating active cards.
- Natural language is the primary way to request help, a different explanation, diagrams, examples, speech/read-aloud, slower steps, harder work or a break. Keep a small accessible secondary settings/assistance menu and optional quick replies such as "I understand" / "Explain differently" only when useful. Never require the child to know or select a technical learning mode. No hiding essential accessibility, safeguarding or exit controls.
- Every embedded exercise has one clear primary action, "Send my answer", placed beside the activity/composer; Enter/accessible alternatives and unmistakable submitted/loading/received/error states. Submission is a structured event validated by the server. Tutor replies in the same chat with a meaningful correction or confirmation. Never silently auto-submit on an exploratory drag or a slider change. Text/numeric answers can be entered in the composer when appropriate. Avoid duplicative independent answer forms competing with the exercise.
- No adult profile administration, reset, SATs results or engine metadata in the active child-like lesson; retain them on the adult profile/record screens. Honest adult-demo/live-model source indicator remains available without clutter.

## Tutor-led learning controller
Implement a persisted, revisioned sequence of curriculum sub-objectives, not just a UI skin. The controller owns the lesson stage, next objective, active activity and allowed next actions:
1. introduce objective; explain one small concept; demonstrate as appropriate.
2. wait for the pupil's response. "I understand" means ready to try, not mastery. "I don't understand", "why", "how", or a help request must invite clarification or change the explanation. If the pupil is unsure how they learn, offer one simple choice at a time or try another approach, with no diagnosis-based assumptions.
3. give a relevant guided exercise to demonstrate understanding. The pupil can ask for help during it without losing work. Tutor uses permitted structured activity events to identify the specific error, provides a targeted hint/example and requests another attempt, not merely a generic right/wrong message.
4. check understanding independently on a distinct item without providing answers. A help request is allowed; if scaffolding becomes necessary, return to teaching/guided practice and use a fresh independent check later. Never count assisted work as independent evidence. Use deterministic marking or human review for unsupported open responses.
5. advance to the next concept only when the defined independent success criteria are met; if uncertain or out of authored content, say so, offer supported revision/human help rather than falsifying completion.
6. finish with a concise summary of what the pupil demonstrated, remaining gaps, saved progress, and a clear "Lesson complete" or "Practice still needed" outcome. Return to timetable/next scheduled lesson via one action. Support leaving/resuming and completing revision; never claim official grades, long-term mastery or school readiness based on the demonstration.

Progress: show concept-based stages (e.g. 1 of 3 learning goals), and completed checks based on saved evidence, not time spent or buttons pressed. Preserve existing scores/records; use a versioned non-destructive migration if a new lesson-flow state is needed. Distinguish a finished practice session from demonstrated understanding. Persist stage and active activity on refresh and isolate by session/profile. Keep resource caps, revision checking and welfare protections. Real-world PE remains teacher supervised.

## Feasibility and truthful mode
Current deployed baseline a635a41f816f33bce7c6e74507d721e57eafe2be was independently verified; live AI is false. Existing Worker/Durable Object, activity marking, profile memory, authored teaching and local read-aloud are sufficient for a conversation-first scripted state machine and responsive UI; no new paid infrastructure is required for that prototype. Current bounded intent recognizers and authored banks do not support unrestricted contextual understanding or on-demand lesson generation. Expand supported intents, topic-specific explanations, validated state transitions and objective banks without faking intelligence. For genuinely dynamic free-text tutoring and curriculum-generated lessons, integrate authorized and tested model inference, grounded curriculum retrieval, academic/safety validation, bounded structured tutor outputs, controlled activity templates and verified free-plan/quota/headroom. Never execute arbitrary generated code or send unrestricted child text to unapproved services. Jamie's development allowance is not live model capacity. Do not enable paid services or make promises about national scale.

## Demonstration acceptance
On a mobile viewport, choose each synthetic pupil and enter the same lesson. The opening screen should feel like a tutor conversation, not a control panel. Demonstrate:
- tutor explains, pupil types "I understand", a single relevant activity appears;
- pupil says "I don't understand that exercise", tutor gives specific help and keeps the draft;
- pupil requests diagrams/shorter steps in natural language, tutor changes its actual explanation without exposing a menu or losing work;
- pupil submits wrong answer, sees the tutor's reply explaining what needs correction, retries, then independently demonstrates understanding on a different item;
- next concept appears only after the evidence gate; final state displays completion/remaining goals and saves it;
- reload, switch profiles and return without leaks or lost stage/draft; test keyboard, touch, focus order, screen reader semantics, network error and duplicate submits; no regressions in existing activities, preference options, safety, quota or progress.
- test all existing topic/timetable routes and representative full journeys across subjects; author sufficiently distinct sub-objectives and checks for genuine multi-part lessons. Do not label existing single-activity material a full validated curriculum.
- Actual browser tests with recorded evidence; Dot independently verifies integrated revision and live release. No competing edits to Jamie's branch. Record handover and exact PR/release request. Preserve already completed subject demonstrations and integrate them through the new flow.

Illustrative chat (not a claim about current behavior):
Tutor: Today we're learning fractions. A fraction tells us how many equal parts we have.
Pupil: I don't get that.
Tutor: Imagine a pizza. I'll show you four equal slices. Each slice is one quarter. [Inline diagram]
Pupil: I understand now.
Tutor: Try sharing three quarters with a friend. [One inline activity + Send my answer]
Pupil submits two slices.
Tutor: You've shared two of four slices, which is two quarters. We need one more quarter. Try again.
Pupil submits three slices.
Tutor: Correct. Now try a different fraction independently. [Fresh task]
Pupil succeeds.
Tutor: You've shown you understand equal parts. Next we'll explore equivalent fractions.
