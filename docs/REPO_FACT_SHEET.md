# Repository fact sheet

- **Child:** start, hear five subtraction questions, speak or use labelled demo input, confirm and receive a follow-up or teacher review (`components/StudentExperience.tsx`, `lib/flow.ts`).
- **Questions:** 52-38, 61-27, 73-45, 40-18, 83-49 (`lib/questions.ts`).
- **Languages:** Hindi and English by default; experimental Gujarati is off unless build flag enabled (`components/LanguageSwitcher.tsx`, `docker-compose.yml`).
- **Labels:** borrowing, place_value, reversed_subtraction, careless_slip, language_issue, mastered, needs_review (`lib/types.ts`).
- **Silence / mishearing:** two failures or two No confirmations lead to review; ambiguous inputs request a number again (`lib/flow.ts`).
- **Low confidence / offline / mic denied:** below 0.6 becomes needs_review; offline uses browser speech and local rules; unavailable mic offers demo inputs (`lib/flow.ts`, `lib/speech/factory.ts`, `components/StudentExperience.tsx`).
- **Teacher:** groups by dominant label, reviews evidence, overrides labels, and exports only teacher-labelled live voice answers (`lib/teacher.ts`, `components/TeacherExperience.tsx`).
- **Impact:** answer-based confidence, needs_review and follow-up rates, median latency and labelled agreement; under 10 labelled answers show too-few warning (`lib/teacher.ts`).
- **Keys:** Sarvam is optional and server-side; browser speech, local rules and demo inputs do not require it (`lib/speech/factory.ts`, `app/api/diagnose/route.ts`).
- **Latency:** application measures elapsed time from speech end to diagnosis or follow-up completion, not independently verified real-world performance (`lib/flow.ts`).
- **Evaluation:** 35 synthetic rows, no real evaluation file in checked data directory; synthetic agreement is not accuracy (`docs/EVALUATION.md`, `data/eval_set.json`).
- **Tests:** `npm test`: 92 passed (command output from this task). Image size: 306660102 bytes from previous `npm run verify:fresh`; non-root `node`, healthcheck on `/` (`Dockerfile`, `docker-compose.yml`).
- **Headers:** nosniff, no-referrer, DENY except same-origin student/teacher framing, microphone self and camera/geolocation disabled (`next.config.ts`).
- **Accessibility:** minimum button size, focus outline and reduced motion are in CSS; no independent accessibility audit is evidenced (`app/globals.css`).
- **Unreviewed:** Gujarati words need native-speaker review; privacy has not been legally reviewed (`README.md`, `docs/PRIVACY_AND_LIMITS.md`).
- **Not implemented:** validated real-user accuracy, cross-device sync, and demonstrated deployment are NOT VERIFIABLE FROM REPO (`docs/EVALUATION.md`, `lib/store.ts`, `docs/DEPLOY.md`).

## Claims the deck MAY make

- Five fixed subtraction questions and seven allowed labels exist (`lib/questions.ts`, `lib/types.ts`).
- Keyless mode and demo-input fallback exist (`lib/speech/factory.ts`, `components/StudentExperience.tsx`).
- Teacher review and override are implemented; audio is not saved by the app (`components/TeacherExperience.tsx`, `app/api/stt/route.ts`).

## Claims the deck must NOT make

Do not claim observed accuracy, learning gains, pilot outcomes, partners, user counts or legal compliance without independent evidence. Synthetic agreement is not a real accuracy estimate (`docs/EVALUATION.md`, `docs/PRIVACY_AND_LIMITS.md`).
