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

## Revision 2 - which outcomes may move stocks (O-1)

`ok: false` means **nothing was written**, without exception. That is the invariant A2 rests on, and it
is now the definition rather than a description:

| Outcome | Written by |
|---|---|
| `ok: false` | nothing - not the tick's own writes, not a settlement, not the command's rule |
| `ok: true, idle: false` | the command applied: a tile claimed, a building placed or raised, an income paid |
| `ok: true, idle: true` | an idle settlement: the tiles-only income less the food upkeep, no gold upkeep, no production |

An idle settlement is `ok: true` because it moved the nation's stocks; a settlement that could not be
applied at all - the food debit would go below zero - is `ok: false` because `applyIncome` refuses
before writing anything. Revision 1 wrote the short-nation case as a refusal with untouched stocks,
which was neither true of the code nor consistent with this record; O-1 caught it, and D-003 revision 2
states the three outcomes.

**What the step writes itself is still only the tick and the outcome list.** Every stock movement in a
step belongs to a module that owns its rule. That is why A2's diff is exactly three lines for a step of
one applied expand between two refusals: the tick, the claimed tile, and the nation's gold.

**The `malformed:` prefix stays.** A validator reason is `malformed: <what is wrong>`; a rule's reason is
its own words. A log reader can therefore tell a broken log from a game refusal without reading the
message text, which is the only thing that makes the distinction useful.

**One more refusal, from O-3.** A second `end-step` for a nation already settled this step is refused
with `ok: false` and writes nothing - it is in the same class as the others: the command was well formed,
the rule answered no, and the state is byte-identical to what it was before.
