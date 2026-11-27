# Project rules

- App must run with no env vars. Never commit secrets.
- Every external service sits behind an adapter in /lib/speech with a keyless fallback (browser speech recognition and speechSynthesis).
- Labels are exactly: borrowing, place_value, reversed_subtraction, careless_slip, language_issue, mastered, needs_review. Never invent labels.
- Confidence below 0.6 means needs_review. Never guess.
- Never write audio to disk or logs. Never show raw audio or student rankings.
- Model names come from env vars. Read https://docs.sarvam.ai/llms.txt before writing any Sarvam code.
- Mobile first (360x800), large buttons, minimal text.
- After each task run lint, typecheck and tests, and list what you changed.
- Make small commits. Do not add features outside the current task.
