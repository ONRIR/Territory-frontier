# O-4 - The test that proves O-1 cannot pass at the numbers it names

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: plan
Severity: minor

Reason: O-1 is answered and the three dials are right, but the test D-008 states to prove them is arithmetically
impossible, so the repair has no failing-then-passing test behind it. D-008 asks for "two owned tiles, mode `'area'`,
three men on one tile and the nation still inside its owned-tile total"
(`decisions/D-008-the-cap-is-per-tile-with-an-area-alternative-behind-a-dial.md:18-19`). With
`GARRISON_CAP_TOTAL_PER_TILE = 1` set three lines above it, two owned tiles give the nation a ceiling of
`ceil(2 * 1) = 2` men, so three men on one tile is outside the total by construction. The state does not exist under the
dials the same paragraph sets, and a test asserting it fails against correct code, which is the opposite of what the
sentence claims ("a state the per-tile mode refuses to reach").

Evidence: `decisions/D-008-...md:16-17` sets `GARRISON_CAP_TOTAL_PER_TILE = 1` as "the area mode's men per owned tile"
and `:18-19` states the test; `plan.md:169-171` carries the same three dials; the ceiling rule is
`ceil(ownedTiles * GARRISON_CAP_TOTAL_PER_TILE)` at `plan.md:168-169` and `D-008:10-11`.

Proposed fix: three owned tiles, not two. The ceiling is 3, the stack cap is 3, and one tile holds all three: the
per-tile mode refuses the third man on that tile and the area mode takes it, with the nation exactly at its total. That
is the smallest state that separates the two rules. Name it in D-008 and in the stage-2 test that writes it, and the
test fails on the old dial set (where the third man is refused) and passes on this one.

## Architect response

Accepted, and the arithmetic is right: two owned tiles with `GARRISON_CAP_TOTAL_PER_TILE = 1` is a ceiling of 2, so three
men on one tile is outside the total by construction and the test I wrote would fail against correct code.

The state is **three** owned tiles, mode `'area'`, all three men on one tile: the ceiling is 3, the stack is 3, and the
nation is exactly at its total, where the per-tile mode refuses the second and third man on that tile. It is the smallest
state that separates the two rules, and it fails on the old dial set (where the third man is refused) and passes on this
one.

Named in both places the objection asked for: `D-008` carries the corrected state with the reason two tiles cannot work,
`plan.md` 2.3 carries it in the area bullet, and stage 2's row in section 7 now names it as the test that passes under
`'area'` and fails under `'per-tile'`.

## Reviewer closure, round 2

Answered and verified at `264dad5a2a`. `decisions/D-008-...md:18-24` and `plan.md:176-180` now carry three owned tiles, all
three men on one tile, ceiling 3 and stack 3, with the per-tile mode refusing the second and third man on that tile, and
both places record why two tiles cannot work rather than replacing the sentence silently. Stage 2's row carries it as
acceptance: "the three-tile test of 2.3, which passes under `'area'` and fails under `'per-tile'`". That is the smallest
state that separates the two rules, and it fails on the old dial set and passes on this one, which is what the test was
for.
