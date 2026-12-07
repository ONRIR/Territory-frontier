# D-004 - A refused command writes nothing, and the step continues

**Decision.** Every command in a step is applied, in order, whatever the ones before it did. A refused
command - malformed, or refused by its own rule - is recorded with its reason and changes nothing. The
step never leaves a half-applied command.

**Why the step continues.** A log is a record of what a player tried to do. Stopping at the first refusal
would make the rest of the log unreadable and would make a replay depend on the refusals as well as the
commands; applying each one and recording the outcome keeps the log's meaning: this is what was asked
for, and here is what the game answered.

**Why a refusal cannot half-apply.** The modules own that, and they already decided it before this task:
`expand` checks `canExpand` before claiming, `build` and `upgrade` decide all four refusals before the
`spend` that is all-or-nothing, `spend` checks every resource before debiting any, and `stepEconomy`
decides the whole upkeep before charging it. The step's job is to call each rule once and record the
answer, and it adds no writes of its own beyond the tick.

**What the step writes itself.** The tick, and the outcome list. Nothing else: every state change in a
step comes from a module that owns its rule. That is what makes A2 provable - the byte difference
between the start and the end of a step is exactly the effects of the commands that were applied, plus
one tick line.

**How it is tested.** A log of three commands - a refused expand on a tile the nation already owns, a
legal expand on a neighbour, and a refused build with an unknown building type - applied to a state whose
byte form was taken first. The test asserts both refusals report a reason, the legal one reports its cost,
and the diff between the two byte forms is exactly three lines: the tick, the claimed tile and the
nation's gold.
