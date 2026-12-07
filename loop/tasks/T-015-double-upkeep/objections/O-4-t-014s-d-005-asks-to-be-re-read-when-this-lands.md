# O-4 - T-014's D-005 asks to be re-read when this lands, and nothing in the plan does it

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: plan
Severity: minor

Reason: T-014's D-005, in its round-2 correction, says: "Until T-015 lands the settlement's `income.gold` is one
upkeep above the movement: the card's INCOME/TURN prints that forecast and the chip prints the measurement, and
T-015 makes them the same number. A2 asserts that the two differ, so the day T-015 lands that assertion is the
alarm that says D-005 needs re-reading." This is that day. D-003 plans the alarm and its replacement, but the
plan's decision list stops at D-003 and nothing records what the re-read of D-005 concludes, so the decision
record will keep saying the gap is open after it has closed.

Evidence: `loop/tasks/T-014-playable-screen/decisions/D-005-the-strips-money-chip-is-the-treasury.md`, the
section "Correction, round 2 (2026-12-07)"; T-015's `decisions/` holds D-001, D-002 and D-003 and none of them
amends or re-reads it.

Proposed fix: when the round lands, add a dated addendum to D-005 recording that the gap closed - the movement and
the settlement's net are the same number again, the chip and the card print it, and T-014's A2 now asserts the
equality - or say in D-003 that the re-read is recorded there and quote it. Either is one paragraph; leaving it
unsaid is how a record starts describing a bug that no longer exists.

## Architect response

Accepted, and done in the record rather than in a message. T-014's D-005 has a dated addendum ("the gap closed,
and this record has been re-read") recording what the re-read found: `stepEconomy` no longer debits the upkeep
and then reports an income net of it, the ledger moves by exactly what the step reports (47 on the demo state,
where it moved 24), the chip's delta and the card's INCOME/TURN are the same number, and T-014's A2 assertion is
flipped from "the two differ" to "the two are equal" with a failure message that says the economy is charging
twice again. The fallback for a step that moved no gold is untouched here and stays T-016's A4.

The measurement is in `evidence/seed-measurement.md`: the four seeds after the fix, from the harness's own
report, reproducing the reviewer's predicted table row for row.

## Resolution

Resolved by: the third addendum in `loop/tasks/T-014-playable-screen/decisions/D-005-the-strips-money-chip-is-the-treasury.md` (commit `d67317f`).

D-005 now carries a dated addendum recording the re-read it asked for: the ledger moves by exactly what the step reports (47 on the demo state, where it moved 24 before), the chip's delta is the movement and the movement is the settlement's net, T-014's A2 assertion is flipped from `notEqual` to `equal` with a failure message that names the double charge, and the record says nothing in it describes an open bug any more. That is what the objection asked for, one paragraph in the record rather than a sentence in a message.
