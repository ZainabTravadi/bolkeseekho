# Privacy and limits

The browser stores pseudonymous IDs, transcripts, answer results, labels and timing in localStorage when available; if storage fails the app uses memory. The teacher can clear live data, but downloaded exports must be deleted separately. Transcripts may contain identifying information if spoken: avoid names and handle exports privately. Demo class data is synthetic and separate from live sessions.

When a Sarvam key is configured and the service is used, audio is sent to Sarvam for transcription, prompt text for speech synthesis, and, if optional chat refinement is enabled and eligible, the child's transcript and question context for chat. Browser speech recognition or synthesis may use the browser vendor's services even without a Sarvam key; consult that provider's terms. This app does not save audio to disk or log it; third-party handling and retention are governed by their own policies. Audio is held temporarily while a request is processed.

- The activity covers Grade 3 subtraction with five fixed questions.
- Rules use answer signatures and cues; they cannot establish a child's reasoning with certainty.
- Speech models may mishear children, especially mixed-language speech.
- This is not a grading tool. The teacher has the final say.
- The repository contains no `data/real_eval.json` at the time of this document; there is no documented real-user validation here. An evaluation file alone does not prove representative validation.
- Gujarati is experimental and disabled by default; its language materials need native-speaker review.
- This project has not been legally reviewed. Do not claim DPDP compliance.
