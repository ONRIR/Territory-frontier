# O-3 - D-003's removal breaks a test the plan says keeps running unchanged, and the record misstates the formula

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: The approach section, D-002 and the risks section all say T-003's and T-007's tests keep running
unchanged, and that the wrapper for the old shape "produces the same bytes as before". `hud-content.test.mjs`
A6 calls `buildSnapshot` and `drawHud` directly - not `demoScreen`, so no wrapper can reach it - and asserts
the card draws MANPOWER and STABILITY with `snapshot.selected.manpower` and `snapshot.selected.stability`, and
deliberately fails a card drawn without its stability value. Removing those two fields makes the assertion read
`undefined` and the test fails. The owner has confirmed the fields come off the card, so the decision stands;
it is the plan's claim about the existing tests that is wrong.

Evidence: `tests/unit/hud-content.test.mjs:136-152` (the card field list, manpower and stability among the
four, values taken from `snapshot.selected`), `:189-192` (a card without its stability value must fail). Also
`src/ui/snapshot.mjs:144` reads `stability: 50 + Math.min(20, floor(totals.tiles / 5))`, while D-003 and
plan.md both quote it as `50 + tiles / 5`.

Proposed fix: name the test that changes and what it asserts instead (four fields plus army and upkeep, with
the label and value pairs updated), drop the "same bytes as before" promise for the wrapper, and quote the
code's own formula in D-003.
