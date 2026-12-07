# D-005 - The byte form grows by a tick line and unit lines

**Decision.** `serializeState` takes two more optional arguments:

- `tick`, written as the first line `tick:<n>` when given;
- `units`, written as `unit:<playerId>:<q>,<r>:<type>:<count>` lines after the building lines, sorted by
  player, then `q`, then `r`, then type, then count.

Both are optional. A caller that passes neither gets exactly the bytes T-001 to T-010 produced, byte for
byte, so every existing test stays valid and the form only grows for a caller that has the new state.

**Why a tick line first.** The tick is the state's identity in time: two states with the same contents at
different ticks are different states, and a replay that lands on the wrong step must not be able to look
identical. Putting it first means a diff between two runs shows the tick before anything else.

**Why unit lines, when units do not exist yet.** A4 requires the byte form to carry the units, and the
alternative - adding the line in T-012 - would change the canonical form mid-run and invalidate every
recorded byte comparison in between. This task fixes the *form* and the *order*; T-012 owns what a unit
type is, how a count changes and what a stack is. The line is not a placeholder: the test builds two
states that differ only in one unit record and asserts the bytes differ, so the line is exercised now
and cannot be added later as a form that was never tested.

**What a unit record is here.** `{ playerId, q, r, type, count }`, all integers and strings, with `count`
a positive integer. The serialiser refuses a record that is not that shape rather than writing `NaN` or
`undefined` into the canonical form.

**What is not written.** Nothing derived: not the yield, not the supply value, not the leaderboard, not
the number of tiles. Every one of those is recomputed from the lines above them, and writing them would
create a second source of truth in the one place that must have exactly one.

## Revision 2 - the unit key, and the duplicate refusal

**`count` is in the sort key.** Revision 1 sorted by player, `q`, `r` and type and left `count` out, so
two records with the same tile and type had an order the sort did not decide - which is exactly what
"byte-identical" cannot tolerate. The key is now `(playerId, q, r, type, count)`, so the order is total
over the fields the line writes.

**A duplicate key is refused, not written twice.** Two records with the same `(playerId, q, r, type)` are
a store that cannot say which is the stack - the canonical form would print both lines in an order the
key now decides but the model does not mean. The serialiser refuses with a reason naming the key rather
than choosing. T-012 owns what a stack is; until it says two records may share a tile and a type, one
record per tile and type is the form's rule.

**The shape is checked before a line is written.** `playerId` and `type` are non-empty strings, `q` and
`r` integers, `count` a positive integer. A record that is not that shape is refused rather than written
as `NaN` or `undefined` into the canonical form.
