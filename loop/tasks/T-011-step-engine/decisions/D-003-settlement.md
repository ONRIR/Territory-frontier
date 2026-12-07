# D-003 - Settlement is the end-step command's, and the tick is not

**Decision.** Within a step, commands are applied in the order they are given. A nation's income and
upkeep settle when its `end-step` command is applied, in the order the commands appear; the tick
advances by exactly one at the end of the step, whatever the commands did.

Settlement for one nation is: `stepEconomy({ ...state, playerId, taxLevel })`, then `applyIncome` with
the income it returns - the full yield less both upkeeps when the nation can pay, or the tiles-only
yield less the food upkeep when it cannot, with its buildings idle. A nation that issues no `end-step`
settles nothing this step; a nation that issues two settles twice, and the log says so.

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
go below zero and the step records that refusal as the end-step's outcome. A nation that cannot pay food
upkeep ends the step with the refusal recorded and its stocks untouched, which is the honest state of a
nation in trouble rather than a silent clamp.
