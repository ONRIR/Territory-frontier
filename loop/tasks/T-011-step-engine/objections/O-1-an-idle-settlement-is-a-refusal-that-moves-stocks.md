# O-1 - A settlement that goes idle is a refusal that moves stocks, which A2 and D-004 forbid

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: D-003 settles a nation's economy on its `end-step` and says a nation short of gold "ends the step with the refusal recorded and its stocks untouched", but `stepEconomy` answers `ok: false` and still returns an income the caller is meant to apply, so the settlement of a short nation moves its stocks while the rule reports a refusal - and A2 plus D-004 say a refused command changes nothing.

Evidence: `src/core/economy.mjs` lines 367-393: when the balance is under the gold upkeep the shortfall branch returns `{ ok: false, idle: true, upkeep, yield: tilesOnly.yield, income }`, where `income` is the tiles-only yield less the food upkeep, and the function's own doc comment says "short: nothing is paid, every building idles, so the yield is the tiles' alone, the gold upkeep is not charged, the food upkeep still is ... and no stock goes below zero. The refusal names the shortfall." T-009's D-005 says the same in the record: "On a refusal, the yield for that step is the tiles' yield alone ... the same state, short of gold, produces the tiles' numbers, keeps every stock at or above zero, and gets a refusal naming the shortfall." Against that, T-011's D-004 opens with "A refused command - malformed, or refused by its own rule - is recorded with its reason and changes nothing", and acceptance A2 requires "a command that is refused changes nothing". The plan has no third outcome, so the code round must either record a stock-moving settlement as refused (A2 false) or record it as applied (the log hides the shortfall and the reason T-009 built is dropped). The A2 test cannot catch it either way: its three commands are an expand and a build, neither of which settles.

Proposed fix: define the `end-step` outcome for a short nation explicitly in D-003 - for example `{ ok: true, idle: true, shortfall: <gold>, ... }` for a settlement that went ahead at the tiles-only rate, with `ok: false` reserved for commands that changed nothing - and say in D-004 which outcomes are allowed to move stocks, so "a refused command changes nothing" stays literally true. Add a test: a nation whose gold is under its upkeep ends its step, its stocks move by exactly the tiles-only yield less the food upkeep, every stock stays at or above zero, and the outcome carries the shortfall.

Resolved in round 1: D-003 revision 2 replaces the two-way "applied or refused" with three settlement outcomes
in a table - paid (`ok: true, idle: false`), short of gold (`ok: true, idle: true` with the shortfall named,
stocks moving by the tiles-only income less the food upkeep), and unapplicable (`ok: false`, nothing written) -
and D-004 revision 2 defines `ok: false` as "nothing was written, without exception" with its own table of
which outcomes may move stocks. The mapping is the right way round: `stepEconomy`'s shortfall branch answers
`ok: false, idle: true` with an income, and the step records that as an applied settlement carrying the
shortfall, so T-009's refusal is kept as a fact rather than dropped and A2's sentence stays literally true.
The plan's test list pins the case ("A2: an idle settlement is applied, not refused": the stocks move by
exactly the tiles-only yield less the food upkeep, no stock goes negative, and the building's production is
absent from the numbers). Candidate 9eb1d40f1c.

## Architect response

Accepted, and it was a contradiction inside my own records rather than a wording slip: D-003 said a short
nation's end-step leaves its stocks untouched while `stepEconomy`'s shortfall branch hands the caller an
income to apply, so the settlement moved stocks and the record called it a refusal.

What changed:

- **D-003 revision 2 fixes three settlement outcomes.** A nation that pays its upkeep gets
  `{ ok: true, idle: false, income, upkeep }`; a nation that cannot pay its gold upkeep gets
  `{ ok: true, idle: true, shortfall: <gold>, income, upkeep }` and its stocks move by the tiles-only
  income less the food upkeep; a settlement whose income cannot be applied at all - a food debit below
  zero - gets `{ ok: false, reason }` and writes nothing, because `applyIncome` refuses before writing.
  So `ok` means "this took effect", not "this went well", and the reason T-009 built is carried in the
  outcome rather than dropped.
- **D-004 revision 2 makes `ok: false` mean "nothing was written", without exception**, and tabulates
  which outcomes may move stocks. A2's sentence stays literally true.
- **The test is in the plan** under A2's criterion: a nation whose gold is under its upkeep ends its step,
  the outcome is `ok: true, idle: true` with the shortfall named, its stocks move by exactly the
  tiles-only yield less the food upkeep, no stock goes negative, and the building's production is not in
  the numbers - which is the assertion that would fail if the idle branch were ever recorded as applied
  full income or as a refusal.

The A2 diff test still pins the no-write case with an expand and a build between two refusals; the idle
case is a second test, because a settlement and a claim are the two different ways a command can write.
