# D-003 - Settlement is the end-step command's, and the tick is not

**Decision.** Within a step, commands are applied in the order they are given. A nation's income and
upkeep settle when its `end-step` command is applied, in the order the commands appear; the tick
advances by exactly one at the end of the step, whatever the commands did.

Settlement for one nation is: `stepEconomy({ ...state, playerId, taxLevel })`, then `applyIncome` with
the income it returns - the full yield less both upkeeps when the nation can pay, or the tiles-only
yield less the food upkeep when it cannot, with its buildings idle. A nation that issues no `end-step`
settles nothing this step, and a nation that issues a second one has it refused (below).

**Why not settle everything at the end of every step.** Because A2 requires that a step of one legal
command between two refused ones differ from the start only by that command and the tick. If income
settled unconditionally, every step would move stocks and no log could describe its own economy. Making
settlement a command puts the economy in the log, which is what makes a replay a replay.

**Why the tick advances regardless.** A step is a turn of the clock, not a turn of a nation: a step where
every command was refused still happened, and a log must be able to say so. Otherwise a refused step
would leave the tick where it was and two different logs would produce the same tick.

**Order.** Nations settle in the order their `end-step` commands appear, which is the order the log
states. That order cannot matter today, because no rule reads another nation's stocks - each nation's
income and upkeep are functions of its own tiles, its own buildings and the map. The test pins that: the
same two `end-step` commands, one log with p1 first and one with p2 first, produce the same final bytes.
If a later rule ever makes one nation's settlement depend on another's, that rule changes this record.

**What settlement cannot do.** It cannot leave a negative stock: `applyIncome` refuses a debit that would
go below zero and the step records that as the end-step's outcome, with `ok: false` and nothing written.

## Revision 2 - the three settlement outcomes, and the second end-step (O-1, O-3)

Revision 1 said a short nation's end-step is "the refusal recorded and its stocks untouched". That was
wrong twice: `stepEconomy`'s shortfall branch returns an income the caller must apply, so the stocks
*move*, and calling that a refusal contradicts A2 and D-004. The outcomes are now fixed as three, and
only the first two write:

| Case | Outcome | Writes? |
|---|---|---|
| the nation pays its upkeep | `{ ok: true, idle: false, income, upkeep }` | yes: the full income |
| the nation cannot pay its gold upkeep | `{ ok: true, idle: true, shortfall: <gold>, income, upkeep }` | yes: the tiles-only income less the food upkeep |
| the income itself cannot be applied (a food debit below zero) | `{ ok: false, reason }` | no: `applyIncome` refuses before writing |

So `ok` means "this took effect", not "this went well for the player". An idle settlement is a real
settlement: the nation's buildings produced nothing, it paid no gold upkeep, and it still fed its
population. The shortfall is in the outcome so the log can say what happened, and the reason T-009 built
is not dropped. `ok: false` is reserved for the case where nothing was written, which is what keeps
A2's and D-004's sentence literally true.

**A second `end-step` for one nation in one step is refused (O-3).** The step tracks which nations have
settled and answers a repeat with `{ ok: false, reason: '<player> has already settled this step' }`,
writing nothing. Revision 1 let a nation settle twice, which made the number of incomes in a step a
function of how many times a caller typed the command - an income multiplier any script or AI could
reach, in the task that fixes the command list for every later task. One settlement per nation per step
is the rule; a nation that wants to end its turn earlier in the step simply places its `end-step` earlier
in the log.

## Revision 3 - the outcome fields the code produces

The settlement outcomes carry exactly these fields, and the tests assert them by name:

| Case | Outcome |
|---|---|
| paid | `{ ok: true, idle: false, income }` |
| idle | `{ ok: true, idle: true, shortfall: <gold>, income }` - `shortfall` is `stepEconomy`'s own `short` |
| unapplicable | `{ ok: false, reason }` |

`income` is the object the economy returned and `applyIncome` applied, so a log can be read back against
the stocks. The step wraps every outcome with `index`, `type` and `playerId`, which is what lets a log
reader line an outcome up with the command that produced it even when a command was malformed and had no
valid type of its own.

`createState` throws rather than refusing when a nation cannot pay for its start tile: a setup that cannot
produce a playable state is a bug in the caller, not a game event, and a refusal there would let a match
begin with a nation owning nothing.

## Revision 4 - the four notes R-1 left, taken

**The outcomes carry `upkeep`.** Revision 2's table said the two applied shapes include the upkeep and the
code did not return it. The code now does, in both: `{ ok: true, idle: false, income, upkeep }` and
`{ ok: true, idle: true, shortfall, income, upkeep }`. It is the number that explains the shortfall, and
T-013's AI will want it without recomputing `nationUpkeep` itself.

**The third outcome is reachable, not a guard.** R-1 note 4 could not reach it with large territories,
where food yield exceeds food upkeep at every tax level. It is reachable at the other end: a single
inhabited **desert** tile yields **0 food** and its population still eats **1**, so a nation with an empty
treasury and gold under its upkeep goes idle with a food debit it cannot pay, and `applyIncome` refuses
it. The test builds exactly that state and asserts the outcome is `ok: false` and that the byte form
differs from the start by only the tick line. So the record's third outcome is a case today's numbers
produce, and the guard is exercised rather than described.
