# Deck facts

Every claim below should be checked against its source immediately before use; population, year and context matter.

- **Verify before use:** ASER 2024 surveyed 649,491 children in rural India. Source: [ASER Centre, ASER 2024 full report, sample table](https://asercentre.org/wp-content/uploads/2022/12/ASER_2024_Final-Report_13_2_24.pdf).
- **Verify before use:** Among rural Std III children, 33.7% overall and 27.6% in government schools could do at least numerical subtraction. Source: [ASER Centre, ASER 2024 national findings, arithmetic](https://asercentre.org/wp-content/uploads/2022/12/ASER_2024_National-findings.pdf). ASER describes the subtraction task as Std II level in its [national presentation](https://asercentre.org/wp-content/uploads/2022/12/ASER-2024-All-India-ppt-Jan-27-11am.pdf).
- **Verify before use:** Children in the same grade have different learning levels; the ASER report presents distributions, not a single result per class. Source: [ASER Centre, ASER 2024 full report](https://asercentre.org/wp-content/uploads/2022/12/ASER_2024_Final-Report_13_2_24.pdf).
- **Verify before use:** Randomized evaluations of Teaching at the Right Level found that tailoring instruction to learning level can improve learning outcomes in the studied contexts; this is not evidence that BolKeSeekho improves outcomes. Source: [J-PAL, Teaching at the Right Level](https://www.povertyactionlab.org/case-study/teaching-right-level-improve-learning).
- **Verify before use:** Sarvam describes Saaras v4 STT as supporting 22 Indian languages plus English; this is model coverage, not a claim that this app supports all of them. Source: [Sarvam, speech-to-text overview](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/overview).

## Claims we can make about OUR product

- **Verify before use:** It is configured to run without a key, with browser speech or demo inputs. Source: `docker-compose.yml`, `lib/speech/factory.ts`, `components/StudentExperience.tsx`.
- **Verify before use:** Its question bank has five questions and its schema has seven labels, including needs_review. Source: `lib/questions.ts`, `lib/types.ts`, `lib/diagnose.ts`.
- **Verify before use:** The app does not write audio to disk or logs. Source: `app/api/stt/route.ts`, `lib/speech/serverStt.ts`; this does not establish third-party retention practices.

## Claims we must NOT make

- Do not claim measured accuracy, learning gains, pilots, users, partners, endorsements or validation unless supported by documented evidence with its population and limits. Source: `docs/EVALUATION.md` and the absence of supporting records in this repository; **verify before use**.
- Do not use any NCERT or UNESCO figure until its original source, population, date and calculation have been checked. Those figures are **not verified** here. Source: no original NCERT or UNESCO source was assessed; **verify before use**.
- Do not claim legal or DPDP compliance, or that external speech providers never retain data. Source: `docs/PRIVACY_AND_LIMITS.md`; **verify before use**.
