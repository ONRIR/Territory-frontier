# T-020d-the-bench-that-separates-the-time

**State:** PLAN · **Round:** 0 · **Depends on:** T-020c (its A2 and A3, ticked at `287a73f8e8`)

## What this is

The measurement T-020c used to carry. It answers one question: how long a decision takes at 432, 4,000, 8,000 and
16,000 cells, with decision time counted apart from command application and drawing, before and after the settlement
work moved into one call per decision.

## Why it is its own task

Main ruled at 10:06 EET that the bench becomes its own task after the code and tests, and again at 10:35 that T-020c's
acceptance shrinks to the eight boxes its round proves. A task that proves a build lands should not be blocked on a
benchmark, and a benchmark taken on a build that did not land would prove nothing either way. The two are still one
claim, so this task refuses to complete on a faster number unless T-020c's A2 and A3 are ticked.

## The baseline it starts from

**158.2 s** is the recorded sum of the two nations' decision calls at 16,000 cells. **63.7 s and 94.5 s** are measured
values of the two nations separately at 16,000 cells, not estimates and not extrapolations. The bench scripts are
`scripts/bench/decide1.mjs`, `tick.mjs` and `scene3.mjs`.

## Bounds

`src/` does not change. The measurement adds bench scripts and a report with its evidence; the order of measurement is
fixed: a visible improvement at 4,096 and 8,000 first, then 16,000 re-measured.

## Not in this task

No engine rule, no AI behaviour, no page. The build that lands and the refusal that is correct were T-020c's.
