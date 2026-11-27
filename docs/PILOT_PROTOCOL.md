# Planned pilot protocol

This is a collection plan, not a claim that a pilot has taken place. Arrange guardian consent and the child's assent before starting. Explain who will handle exports and how they can request deletion; do not collect names or faces in the app or export. Do not photograph or record the session. Audio is processed to text and is not saved by this app; check the browser and any external provider's privacy terms separately.

**English consent script:** “We would like to try a subtraction activity with your child. The app turns speech into text and the teacher reviews the answers. We will not keep audio or collect names or faces. Taking part is voluntary. You or your child can stop at any time without giving a reason. May your child take part?” Ask the child: “Would you like to try? You can stop whenever you want.” Record consent separately according to the organiser's policy, without putting names into the app.

**हिंदी सहमति:** “हम आपके बच्चे के साथ घटाव की एक गतिविधि आज़माना चाहते हैं। ऐप बोली को लिखित शब्दों में बदलता है और शिक्षक जवाब देखते हैं। हम ऑडियो नहीं रखेंगे और नाम या चेहरे नहीं लेंगे। भाग लेना आपकी मर्ज़ी है। आप या बच्चा किसी भी समय बिना कारण बताए रुक सकते हैं। क्या आपका बच्चा भाग ले सकता है?” बच्चे से पूछें: “क्या तुम यह आज़माना चाहोगे? तुम कभी भी रुक सकते हो।” आयोजक की नीति के अनुसार सहमति अलग रखें; ऐप में नाम न लिखें।

1. Use Live sessions and ask the child to answer the first three subtraction questions aloud. Let them stop at any time; do not pressure them or infer a result if they stop.
2. The current app saves only after all five questions. After the child leaves, use the Demo voices empty/silence input twice for each of the remaining two questions to finish the session. Do not label or export those placeholders as child answers. If this cannot be done, do not claim the incomplete session was collected.
3. On /teacher, choose Live sessions. The teacher or parent reviews and labels each of the three actual answers; leave the two placeholders unlabelled. Export labelled answers, protect the downloaded transcripts, and save the file as `data/real_eval.json` in a private working copy. Do not commit it without appropriate consent.
4. Run `npm run eval:report` (or `npm run eval -- --set data/real_eval.json`). Review disagreements with the teacher. Fewer than 30 real answers are indicative only; three answers from a child are not three independent children.

If results are poor, say: “The tool did not reliably match the teacher's labels in this set. We need to investigate errors and improve it before drawing conclusions.” Share the count and selection limitations, not an invented success rate.

## What we did NOT do

This plan does not establish that consent was obtained, a pilot was run, a representative sample was collected, learning improved, or the app was validated. Do not describe planned activities as completed.
