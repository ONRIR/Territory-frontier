# O-1 - M3 claimed a drawn delta the drawing cannot produce

Status: RESOLVED
Closed: withdrawn at revision `b46e7db` and corrected at `b52c27f`. Section 1a now states that the strip draws non-gold resources gross and that "one function owns the income" is true of the settlement and the card and not of the strip; M3 asserts only the settlement-versus-nationIncome pair and the key set, with the strip's exclusion and its reason beside the run in the evidence file; and the third home is registered as T-026 on the board at `b49bce65c`. Checked by me at the tip: the plan's M3 text, the run's own numbers (research: the settlement says 6, the income function says 3) and `snapshot.mjs:167-176` all agree.
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: The plan's M3 said the new shape would pass because "the settlement subtracts the iron charge because the income function
does, and the drawn iron delta matches it". The second half cannot hold: `snapshot.mjs:167-176` reads `income.income.gold` for
gold, `income.income.food` for food only because of the `foodIsCharged` special case, and `produced.yield[id]` - the gross
yield - for every other resource. So under a third charge the strip would still draw that resource gross, and the run would
either fail for a reason this task does not fix or, with the assertion dropped, leave the reader believing the strip had been
checked.

Proposed fix: assert only what the change makes true - the settlement against the income function, key for key - and record the
strip as a third home with its own task. Done in the revision, and it is the shape the round landed.
