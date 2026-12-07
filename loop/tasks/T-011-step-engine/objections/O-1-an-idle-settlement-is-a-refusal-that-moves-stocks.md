# O-1 - A settlement that goes idle is a refusal that moves stocks, which A2 and D-004 forbid

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: D-003 settles a nation's economy on its `end-step` and says a nation short of gold "ends the step with the refusal recorded and its stocks untouched", but `stepEconomy` answers `ok: false` and still returns an income the caller is meant to apply, so the settlement of a short nation moves its stocks while the rule reports a refusal - and A2 plus D-004 say a refused command changes nothing.

Evidence: `src/core/economy.mjs` lines 367-393: when the balance is under the gold upkeep the shortfall branch returns `{ ok: false, idle: true, upkeep, yield: tilesOnly.yield, income }`, where `income` is the tiles-only yield less the food upkeep, and the function's own doc comment says "short: nothing is paid, every building idles, so the yield is the tiles' alone, the gold upkeep is not charged, the food upkeep still is ... and no stock goes below zero. The refusal names the shortfall." T-009's D-005 says the same in the record: "On a refusal, the yield for that step is the tiles' yield alone ... the same state, short of gold, produces the tiles' numbers, keeps every stock at or above zero, and gets a refusal naming the shortfall." Against that, T-011's D-004 opens with "A refused command - malformed, or refused by its own rule - is recorded with its reason and changes nothing", and acceptance A2 requires "a command that is refused changes nothing". The plan has no third outcome, so the code round must either record a stock-moving settlement as refused (A2 false) or record it as applied (the log hides the shortfall and the reason T-009 built is dropped). The A2 test cannot catch it either way: its three commands are an expand and a build, neither of which settles.

Proposed fix: define the `end-step` outcome for a short nation explicitly in D-003 - for example `{ ok: true, idle: true, shortfall: <gold>, ... }` for a settlement that went ahead at the tiles-only rate, with `ok: false` reserved for commands that changed nothing - and say in D-004 which outcomes are allowed to move stocks, so "a refused command changes nothing" stays literally true. Add a test: a nation whose gold is under its upkeep ends its step, its stocks move by exactly the tiles-only yield less the food upkeep, every stock stays at or above zero, and the outcome carries the shortfall.

## Architect response
