# D-002 - Three tax levels, and stability as a real quantity

**Decision.** Exactly three tax levels, each a gold rate and a stability delta. The three are the
only accepted values and a fourth is refused, not clamped. Stability is an integer in 0..100 with a
stated base, computed from the tax level, and it is part of the model rather than a display number.

```json
{
  "base": 60,
  "levels": {
    "low":    { "gold": 10, "stability": 10 },
    "medium": { "gold": 15, "stability": 0 },
    "high":   { "gold": 22, "stability": -15 }
  }
}
```

A tile's gold is `floor(population * tax.gold / 100)`, so at the demo's scale a nation's gold income is
about 10, 15 or 22 percent of its population per step. Stability is
`clamp(base + tax.stability, 0, 100)`: 70, 60 or 45.

**Why these three and not a slider.** Section 7.4 of the design document names three levels and their
cost: raising taxes may lower satisfaction, investment and stability. A slider would make the
trade-off a matter of arithmetic; three named levels make it a decision, and they are also what the
HUD's strip can show without inventing a control. The refusal rather than a clamp is the same rule the
rest of the codebase follows for an enum (`src/ui/snapshot.mjs`'s tables, the terrain table): a value
the model does not define is a bug in the caller, and clamping hides it.

**Why stability lives here and not in the UI.** `src/ui/snapshot.mjs` marks `stability` PLACEHOLDER
today: the card prints a number nothing computes. From this task the number has a source. T-014 is
where the card reads it; this record is where it starts to exist.

**What stability does, and what it does not.** In this task it is computed and stored; its effects -
on income, on unrest, on occupation - belong to the systems that need it (T-009's upkeep consequences,
and later the occupation system). Nothing in this task reads it to change a rate, and this record says
so, so that a later task's effect is an addition rather than a reinterpretation.
