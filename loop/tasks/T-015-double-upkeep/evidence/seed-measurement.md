# The four seeds, measured after the fix

`reportMatches([7, 5, 11, 23], STEP_LIMIT)` on the round's tree (`b7976cf`), the harness's own report, nothing
transcribed by hand:

| seed | outcome | step | reason | winner | tiles p1/p2 | refusals |
| --- | --- | --- | --- | --- | --- | --- |
| 7 | draw | 40 | draw at the step limit | none | 258 / 142 | 0 |
| 5 | decided | 14 | surrender | p1 | 380 / 9 | 0 |
| 11 | draw | 40 | draw at the step limit | none | 374 / 12 | 0 |
| 23 | decided | 9 | map control | p1 | 404 / 0 | 0 |

Two of four decide, the drawn set is exactly `[7, 11]`, and every seed ends inside the step limit - the bar
A-020 re-baselined, with both drawn seeds named in T-013's D-008 as the churn cases. The reviewer's prediction
for the same run (O-1's table) is reproduced row for row, including seed 11's 374/12.

`node --test tests/unit/match-ai-versus-ai.test.mjs` asserts this: the drawn set is compared with `[7, 11]`, so
a seed moving either way fails the test and tells the next reader the record is out of date. T-018 is where the
bar goes back to three of four.
