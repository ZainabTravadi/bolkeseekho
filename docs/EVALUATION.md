# Evaluation report

## What these numbers mean

**Synthetic fixtures were written to match the rules. Agreement checks the code; it is not evidence of accuracy.** Only real rows from teacher-labelled spoken answers can provide evidence; fewer than 30 real answers are indicative only, and representativeness still matters.

Report date (UTC): 2026-11-27. This report reruns the local rules, not optional Sarvam refinements.

Real evaluation file: not present.

No real evaluation file exists. To create one:

1. Run live student sessions with consent and complete the five-question flow.
2. On /teacher, select Live sessions and label the answers after reviewing them.
3. Select Export labelled answers and save the JSON as `data/real_eval.json`.
4. Run `npm run eval:report`; keep the exported transcripts private and do not commit them without appropriate consent.

## All rows (mixed sources; not an accuracy estimate)

Samples: 35
Overall agreement: 100.0% (35/35)
needs_review rate: 14.3% (5/35)

Per-label agreement is the proportion of rows with that teacher/fixture label predicted correctly (recall).

| Expected label | Agreement |
| --- | ---: |
| borrowing | 100.0% (8/8) |
| place_value | 100.0% (2/2) |
| reversed_subtraction | 100.0% (7/7) |
| careless_slip | 100.0% (4/4) |
| language_issue | n/a (0/0) |
| mastered | 100.0% (9/9) |
| needs_review | 100.0% (5/5) |

Confusion matrix: rows are expected labels; columns are rules predictions.

| Expected \ predicted | borrowing | place_value | reversed_subtraction | careless_slip | language_issue | mastered | needs_review |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| borrowing | 8 | 0 | 0 | 0 | 0 | 0 | 0 |
| place_value | 0 | 2 | 0 | 0 | 0 | 0 | 0 |
| reversed_subtraction | 0 | 0 | 7 | 0 | 0 | 0 | 0 |
| careless_slip | 0 | 0 | 0 | 4 | 0 | 0 | 0 |
| language_issue | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| mastered | 0 | 0 | 0 | 0 | 0 | 9 | 0 |
| needs_review | 0 | 0 | 0 | 0 | 0 | 0 | 5 |

## Synthetic

Samples: 35
Overall agreement: 100.0% (35/35)
needs_review rate: 14.3% (5/35)

Per-label agreement is the proportion of rows with that teacher/fixture label predicted correctly (recall).

| Expected label | Agreement |
| --- | ---: |
| borrowing | 100.0% (8/8) |
| place_value | 100.0% (2/2) |
| reversed_subtraction | 100.0% (7/7) |
| careless_slip | 100.0% (4/4) |
| language_issue | n/a (0/0) |
| mastered | 100.0% (9/9) |
| needs_review | 100.0% (5/5) |

Confusion matrix: rows are expected labels; columns are rules predictions.

| Expected \ predicted | borrowing | place_value | reversed_subtraction | careless_slip | language_issue | mastered | needs_review |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| borrowing | 8 | 0 | 0 | 0 | 0 | 0 | 0 |
| place_value | 0 | 2 | 0 | 0 | 0 | 0 | 0 |
| reversed_subtraction | 0 | 0 | 7 | 0 | 0 | 0 | 0 |
| careless_slip | 0 | 0 | 0 | 4 | 0 | 0 | 0 |
| language_issue | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| mastered | 0 | 0 | 0 | 0 | 0 | 9 | 0 |
| needs_review | 0 | 0 | 0 | 0 | 0 | 0 | 5 |

## Real

Samples: 0
Overall agreement: n/a (0/0)
needs_review rate: n/a (0/0)

Per-label agreement is the proportion of rows with that teacher/fixture label predicted correctly (recall).

| Expected label | Agreement |
| --- | ---: |
| borrowing | n/a (0/0) |
| place_value | n/a (0/0) |
| reversed_subtraction | n/a (0/0) |
| careless_slip | n/a (0/0) |
| language_issue | n/a (0/0) |
| mastered | n/a (0/0) |
| needs_review | n/a (0/0) |

Confusion matrix: rows are expected labels; columns are rules predictions.

| Expected \ predicted | borrowing | place_value | reversed_subtraction | careless_slip | language_issue | mastered | needs_review |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| borrowing | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| place_value | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| reversed_subtraction | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| careless_slip | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| language_issue | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| mastered | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| needs_review | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

## Mismatches

Transcripts are omitted to reduce disclosure; inspect the source file privately.

None.


## Real error analysis

No real rows available to analyse.
