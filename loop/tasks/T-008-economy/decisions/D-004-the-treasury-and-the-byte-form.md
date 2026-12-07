# D-004 - The treasury store, its refusals, and the lines it adds

**Decision.** The treasury holds the eight non-money resources per nation as non-negative integers,
with the ledger's own idiom - `balanceOf`, `credit`, `debit`, `entries` - and the ledger's own
refusals: a non-integer or negative amount is refused with a reason, and a debit larger than the
balance is refused rather than clamped to zero.

**Why copy the ledger's shape instead of inventing one.** The codebase then has one way to hold a
stock: `{ ok, balance }` or `{ ok: false, reason }`. A reviewer reading a new module does not have to
learn a second convention, and a later task (T-009's build costs, T-012's recruitment) spends through
the same two functions.

**The canonical byte form gains one line per nation per resource**, after the player balance lines and
before the start-tile lines, sorted by nation id and then by the resource order in D-001's table (a
fixed array, not alphabetical: the order is part of the record so that a reader of the bytes knows
what the next field is):

```
resource:<player>:<resource>:<amount>
```

All eight are written, including the zeroes, so the byte form is the same shape whatever a nation
happens to hold and two states that differ in one stock differ in one line. Gold is not written here:
it is the `player:<id>:<balance>` line the ledger already writes, per D-003.

**Why the bytes matter to this task at all.** A1 asks that a refused spend leave "the serialised state
byte-identical", so the serialiser has to carry the stocks before the criterion can be tested. T-011
extends the same byte form with the tick, the buildings and the units; this task only adds what it
owns, in the place the rest will follow.
