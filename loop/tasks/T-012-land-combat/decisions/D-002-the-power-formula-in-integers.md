# D-002 - The power formula, in integers

Status: decided. Rev 1, 2026-12-07.

## Context

Section 4.2 gives `P = B x T x S x E` and says numerical superiority alone should not always be enough.
The task's A2 requires P to be computable for known B, T, S and E and each factor to move P in its
stated direction with the others held. JavaScript numbers are floats, and a float P is a P no test can
assert by name.

## Decision

Four integer factors, multiplied, never divided:

```
B = sum over the force's unit records of count x (attack if attacker, defence if defender)
T = the side's terrain factor as a percentage (D-003), an integer
S = the side's supply factor as a percentage (D-004), an integer
E = the force's experience factor as a percentage (D-005), an integer
P = B x T x S x E
```

A fight is decided by comparing `P_attacker` against `P_defender`. Nothing divides, so nothing rounds,
and P is exact and reproducible on any machine.

**E is the force's own experience factor**, computed from its records' points weighted by count:
`E = floor(sum(count x pointsFactor(record)) / sum(count))`. One integer per side, so the product stays
one product and a mixed force is priced at its average rather than its best unit.

## Why

- **A product is what makes all four factors matter.** With a product, a side that is 2x on terrain and
  2x on supply is 4x, and the smallest factor can still decide a close fight. A sum would let a large B
  swamp everything, which is exactly the failure section 4.2 warns about.
- **Integers because the byte form is the state.** The engine's state is the serialised text, and a fight
  must be a function of that text alone. A float P would make the fight depend on floating-point
  arithmetic, which the state does not carry.
- **No division of the two powers.** `P_a > P_d` is the decision; a ratio would need a rounding rule and
  would put a float back in the middle of the most load-bearing line in the task.
- **B is per side, not per unit, and role-dependent.** The same tanks defend their own tile at 10 each
  and attack at 14 each. That is what makes a defender's advantage real without a hidden multiplier, and
  it is why D-006 can say a tie holds the tile for the defender: the defender's B already carries defence.

## Consequences

`src/core/combat.mjs` exports `powerOf(side)` and `resolve(attack, defend)`. A2's test names a P: six
infantry defending plains at S 100 and E 100 give `B = 48`, `P = 48 x 100 x 100 x 100 = 48,000,000`.
