# T-021 - The feel of the two games: movement, combat and expansion

**Requester:** the orchestrator operator (Main), at 18:29 EET on 2026-12-07, from the owner's direction recorded in
`docs/design/direction-2026-12-07-the-feel-of-the-two-games.md`.
**Depends on:** T-017 (the screen the feel will be felt on). **Position: after T-017b, first of the arc.**

## Why this task exists

The owner's ruling to us: the game must feel like the family it belongs to, not merely be inspired by it. The feel
comes from three rules the engine does not have, not from the shape of the tile:

1. **Real time** instead of one player ending a step at a time.
2. **A share of your force** sent at a target, instead of an exact count.
3. **Forces growing with territory and resources** over time, instead of only by recruit.

Everything else he listed - fronts, defence with terrain and fortifications, land/sea/air directions, paths and
speeds, weapons with range and upkeep, supply and fuel, occupation - sits on top of those three, and his own
additions (the air layer, the deeper naval layer, occupation and administration, drawing on the map) come after
them in his own order.

## What this task is

**A plan and a cost, and nothing else.** No engine rewrite begins until Main has read the plan and the owner has
seen what it costs. That is the requester's own rule for this arc and it overrides the loop's usual path to code.

## In scope

1. **The three rules, each placed.** For each: the exact places in the current engine it changes, the modules it
   touches, and the criteria of existing tasks it re-baselines, named.
2. **The cost, measured.** The number of source files and test files the change touches, counted from the tree and
   not estimated, and the number of existing criteria that would have to be re-baselined.
3. **What the owner will see.** One demonstration on today's engine of the difference the three rules make - a
   state or a match, drawn and measured - so the cost is visible in play and not only in a table.
4. **What we keep.** Which rules of the two games we deliberately do not copy, and why, so the record shows the
   choice rather than its absence.

## Out of scope

- Any change to `src/` or `tests/`. This task produces records, not code.
- The extra layers (air, naval, occupation) - they are T-022.
- Drawing on the map - it is T-023.
- The grid: the ruling recorded in the direction document is that the hex grid stays, and this task does not
  reopen it.
- Palette and colour: the owner's decision, still open.

## Rules that apply to this task

- The round stops at the plan. Implementation needs Main's word in the record, and the owner's sight of the cost.
- Every number in the plan is measured from the tree or from a run, with the command that produces it.
- Nothing in this arc is called released before the owner has tried it on his phone.
