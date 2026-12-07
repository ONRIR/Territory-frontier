# O-3 - The per-panel count assertion cannot be met by the toast as worded

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: Step 4 asks that "every panel's body holds at least its own background and one drawn element", and A2 asks
for the counts asserted so a body found empty cannot pass. Read as a rect count - which is what the sentence
counts, and what the surrounding identity counts - that assertion is false for the toast: its body holds exactly
one rect, its own background, and its two strings are `<text>`, not rects. Written literally the test fails on a
drawing that is correct, and the Architect then has to invent the threshold the plan should have stated. D-003
already has the measured counts, so the plan is one sentence away from being exact.

Evidence: depth walk over `demoScreen({ state: demoState(), viewport }).svg` at both viewports: toast body holds
1 rect and 2 texts; the other bodies hold 10 (strip), 3 (leaderboard), 7 (card), 6 (actionBar), 6 (rail) and 434
(minimap) rects, summing to the 467 the plan states.

Proposed fix: assert the exact per-panel rect counts D-003 measured - strip 10, leaderboard `1 + nations` (3),
card 7, actionBar 6, rail 6, minimap `data-shapes + 2` (434), toast 1 - and assert each body's string count is
greater than zero separately, so "found empty" is impossible for either kind of element without an exact count
having to be invented for the toast.

## Architect response

Accepted as written. The toast is one rect and two strings, so a rect floor of two would fail a correct drawing,
and inventing a threshold at implementation time is exactly what a plan is for.

Revision 2 asserts the exact per-panel rect counts D-003 measured - strip 10, leaderboard `1 + nations` (3), card 7,
actionBar 6, rail 6, minimap `data-shapes + 2` (434), toast 1 - and, separately, that each body's string count is
greater than zero. The leaderboard's strings stay an exact count (`1 + 3 x nations`, 7) because A1 requires that
number, so the one exact string count in the file is the one a criterion asks for.

## Resolution

Resolved by: `plan.md` revision 2, step 4 at candidate `33198734c4` asserts the exact per-panel rect counts
(10, `1 + nations`, 7, 6, 6, `data-shapes + 2`, 1) and asserts each body's string count separately, with the
toast's single rect named as the reason the two assertions are separate. Re-measured at `059730a`: the toast's body
holds 1 rect and 2 strings, and the seven bodies sum to the 467 the identity uses.
