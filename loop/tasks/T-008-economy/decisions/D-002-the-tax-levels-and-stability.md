# D-002 - Three tax levels, and stability as a real quantity

Revision 2, 2026-12-07: the gold rates are raised to 25/40/55 after O-3, and the measurement behind
them is in D-001.

**Decision.** Exactly three tax levels, each a gold rate and a stability delta. The three are the
only accepted values and a fourth is refused, not clamped. Stability is an integer in 0..100 with a
stated base, computed from the tax level, and it is part of the model rather than a display number.

```json
{
  "base": 60,
  "levels": {
    "low":    { "gold": 25, "stability": 10 },
    "medium": { "gold": 40, "stability": 0 },
    "high":   { "gold": 55, "stability": -15 }
  }
}
```

A tile's gold is `floor(population * tax.gold / 100)`, so a nation's gold income is roughly a quarter,
two fifths or just over half of the population its land carries, minus the per-tile rounding D-001
measures. Stability is `clamp(base + tax.stability, 0, 100)`: 70, 60 or 45.

**Why these numbers.** Revision 1 used 10/15/22 and put the low level at a deficit on the demo map (22
gold against 23 upkeep on the reviewer's measurement, 6 against 23 on the per-tile one). Raising the
rates is the fix the objection asked for: on the opening position the three levels now leave +16, +47
and +81 gold a step, so the cheapest level is a real choice with a real cost and the dearest is worth
its stability price. The direction is unchanged and is section 7.4's: raising taxes lowers stability.

**Why three and not a slider.** Section 7.4 of the design document names three levels and their cost:
raising taxes may lower satisfaction, investment and stability. A slider would make the trade-off a
matter of arithmetic; three named levels make it a decision, and they are also what the HUD's strip
can show without inventing a control. The refusal rather than a clamp is the same rule the rest of the
codebase follows for an enum (`src/ui/snapshot.mjs`'s tables, the terrain table): a value the model
does not define is a bug in the caller, and clamping hides it.

**Where A3's movement is asserted.** The criterion moves the tax level and watches gold and stability
part company, so it has to be asserted on a state where the floor does not collapse two levels into
one. The A3 test states its fixture: the demo map's p1 territory (seed 7, 40 tiles, 222 population),
where gold is 39 / 70 / 104 and stability 70 / 60 / 45 - three distinct values each way, gold rising
and stability falling. A nation of a single 14-person tile would give 3 / 5 / 7 gold at these rates,
which is still distinct; a nation of one 2-person tile would give 0 / 0 / 1 and would not, so the test
does not use one and says so.

**Why stability lives here and not in the UI.** `src/ui/snapshot.mjs` marks `stability` PLACEHOLDER
today: the card prints a number nothing computes. From this task the number has a source. T-014 is
where the card reads it; this record is where it starts to exist.

**What stability does, and what it does not.** In this task it is computed and stored; its effects -
on income, on unrest, on occupation - belong to the systems that need it (T-009's upkeep consequences,
and later the occupation system). Nothing in this task reads it to change a rate, and this record says
so, so that a later task's effect is an addition rather than a reinterpretation.
