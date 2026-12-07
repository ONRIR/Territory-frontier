# D-003 - One money: gold is the ledger's balance

**Decision.** Gold is the money `src/core/ledger.mjs` already holds. The treasury keeps the other eight
resources. `stocksOf` returns all nine, reading gold from the ledger, and `spend` is all-or-nothing
across all nine: it debits every part of a cost or none of it.

**Why.** T-001's ledger is the only money in the codebase, the expansion rule pays out of it, and its
`entries()` is already part of the canonical byte form. Adding a ninth stock called `gold` beside it
would give the game two balances that can disagree, and the first thing to break would be the
expansion cost: a nation could afford a tile by one measure and not the other. So the economy reads
the ledger rather than copying it.

**What that costs.** The treasury's API is not quite symmetric with the ledger's: `stocksOf` merges
two stores, and `spend` has to be all-or-nothing across both. The alternative - one store for all
nine, with the ledger deleted - would change T-001's contract and the expansion rule's tests, which
this task's out-of-scope list forbids.

**How the all-or-nothing is done without a transaction.** `spend` first asks `canAfford` for every
resource in the cost, and only then debits. Because nothing between the check and the debit can change
the stores in a single-threaded pure function, the check-then-debit pair is atomic in practice, and the
A1 test asserts both halves: a spend that is short in one resource leaves the other eight byte-identical,
and the ledger's balance untouched.
