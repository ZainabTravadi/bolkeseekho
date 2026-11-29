# Eight-slide deck blueprint

All statistics below are EXTERNAL, verify before use; product facts cite repository files. Assets are described in `docs/assets/screens/README.md` and `docs/assets/diagrams/`.

## 1. Speak to show the thinking
- Five subtraction questions (`lib/questions.ts`).
- Teacher reviews likely reasons (`components/TeacherExperience.tsx`).
- Visual: `docs/assets/screens/student-start-en.png`.
- Speaker note: Introduce this as a prototype for spoken explanations.
- Claim limit: Not a validated tutor or grading tool.

## 2. One grade, different needs
- EXTERNAL, verify before use: ASER 2024 reports 33.7% of rural Grade 3 children could do at least subtraction (`docs/DECK_FACTS.md`).
- EXTERNAL, verify before use: ASER describes differences within a grade (`docs/DECK_FACTS.md`).
- Visual: `docs/assets/screens/student-question.png`.
- Speaker note: This is a national rural survey, not a result from our product.
- Claim limit: No observed users or frequency within this project.

## 3. Hear, confirm, review
- Student confirms recognised answer; rules run first (`lib/flow.ts`, `app/api/diagnose/route.ts`).
- Teachers review and override (`components/TeacherExperience.tsx`).
- Visual: `docs/assets/diagrams/system.svg`.
- Speaker note: The teacher has the final say.
- Claim limit: This is a likely reason, not a diagnosis of a child.

## 4. Two answers, two clues
- 52-38: 24 and 26 map to different signatures (`lib/questions.ts`, `lib/diagnose.ts`).
- Voice allows a child to explain (`components/StudentExperience.tsx`).
- Visual: `docs/assets/screens/student-confirm.png`.
- Speaker note: These are illustrative examples, not recorded children.
- Claim limit: Signature matches do not prove reasoning.

## 5. Learners and teachers
- Grade 3 learners and reviewing teachers are the intended users (`README.md`).
- EXTERNAL, verify before use: UDISE+ 2024-25 booklet at dashboard.udiseplus.gov.in reportedly gives primary enrolment of 104,381,347. Assuming equal grade sizes gives about 20.9 million per grade; this estimate is not measured Grade 3 enrolment.
- Visual: `docs/assets/screens/teacher-demo.png`.
- Speaker note: The primary total and equal-size estimate need source verification.
- Claim limit: Addressable market is not verified from this repository.

## 6. Works with fallbacks
- Browser speech and demo input provide alternatives to optional server speech (`lib/speech/factory.ts`).
- Teacher review and local storage are dependencies (`lib/teacher.ts`, `lib/store.ts`).
- Visual: `docs/assets/diagrams/fallback-chain.svg`.
- Speaker note: Availability depends on browser, device and network.
- Claim limit: Do not imply all browsers support voice.

## 7. A modest next step
- A consent-based teacher pilot is planned (`docs/PILOT_PROTOCOL.md`).
- EXTERNAL, verify before use: Teaching at the Right Level evidence concerns studied interventions, not this product (`docs/DECK_FACTS.md`).
- Visual: `docs/assets/screens/presenter.png`.
- Speaker note: Propose collecting and reviewing teacher-labelled responses.
- Claim limit: Do not claim a completed pilot, partner or launch.

## 8. Evidence before expansion
- Synthetic evaluation checks rules, not real accuracy (`docs/EVALUATION.md`).
- Planned: collect consented real answers and investigate errors (`docs/PILOT_PROTOCOL.md`).
- Visual: `docs/assets/diagrams/answer-flow.svg`.
- Speaker note: Report real accuracy only after appropriate data and review.
- Claim limit: No real-world performance or learning gain claim.
