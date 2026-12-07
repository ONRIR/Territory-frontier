# D-003 - One money, and one home for every resource

Revision 2, 2026-12-07, answering O-1.

**Decision.** Every resource has exactly one store, and every other place reads it. Gold is the money
`src/core/ledger.mjs` already holds. Population is the tiles' - it is summed from the map on every
read and has no counter anywhere. The treasury holds the other seven. `stocksOf` returns all nine,
each from its owner, and `spend` is all-or-nothing across the resources a cost names.

**Why.** T-001's ledger is the only money in the codebase, the expansion rule pays out of it, and its
`entries()` is already part of the canonical byte form. Adding a ninth stock called `gold` beside it
would give the game two balances that can disagree, and the first thing to break would be the
expansion cost: a nation could afford a tile by one measure and not the other. Population is the same
argument one resource over, which is what revision 1 got wrong: a treasury counter beside the tiles'
sum would let a spend lower the counter while the map still said otherwise, and the map is immutable,
so the counter could never be brought back into line.

**What that costs.** `stocksOf` merges three sources, and `spend` has to be all-or-nothing across
them. The alternative - one store for all nine, with the ledger deleted - would change T-001's
contract and the expansion rule's tests, which this task's out-of-scope list forbids.

**Population is not spent by this task.** `spend` refuses a cost that names `population`, with the
reason "population is not spent by this module; T-012 says where a recruited man comes from". Refusing
rather than ignoring the entry is deliberate: a caller that asks to spend population has a model in
mind that does not exist yet, and a silent no-op would let that model ship.

**How the all-or-nothing is done without a transaction.** `spend` first asks `canAfford` for every
resource in the cost, and only then debits. Because nothing between the check and the debit can change
the stores in a single-threaded pure function, the check-then-debit pair is atomic in practice, and the
A1 test asserts both halves: a spend that is short in one resource leaves the other stores
byte-identical, and the ledger's balance untouched.
