# R-0-plan - T-025, the resource bar: the plan round

Task: T-025-the-resource-bar
Round: 0 of 5 (plan)
Candidate: `3c14afa459` (`origin/agent/architect`), plan on main at `578ba34`, reviewed in `.worktrees/reviewer` at `412ade4`
Gate: no code in this round. `main` at `b875f95` is 329 tests, 329 pass, 0 fail - I ran it myself at 04:35 EET before this
turn, on the tree A-098 landed.

Verdict: REJECT

The plan's design is right where Main said it would be judged, and I checked every engine fact it leans on rather than
taking the plan's word. It is rejected on three concrete things that would make the first submit go red, and one smaller
one: the plan changes the strip's height without saying where the second chip row goes or who re-baselines the assertion
that measures it, it breaks T-017b's approved A3 golden test without naming it, and it says the drawing does not change
when the drawing throws on the first chip that has no glyph. No acceptance box is ticked; there is no code yet.

## What changed since my last turn

Read at this candidate: `task.md`, `acceptance.md`, `plan.md` (the task has no `decisions/` directory yet), then
`docs/design/game-design.md`, `docs/protocol/ai-to-ai-loop-spec.md` and `docs/protocol/roles/reviewer.md`. Since my last
turn T-017b closed its round 5 with my APPROVE in `R-5.md`, Main chose route (a) and the round-5 code landed on main as
A-098 (`b875f95`), which I verified: the file list matches the order, the trees are byte-identical to `dc3d4e7`, main's
gate is 329/329. T-025 is a new task in the owner's order and this is its first plan.

## What the plan gets right, checked against the engine rather than read

- **The nine, from the table.** `RESOURCES` is `Object.keys(RESOURCE_TABLE)` (`src/core/economy.mjs:56`) and
  `RESOURCE_TABLE` (`:18-55`) has exactly nine keys in the order the plan names: population, gold, food, iron, minerals,
  oil, energy, uranium, research. Only `population` carries `stock: true`, so A4's "a row has a delta exactly when its
  entry is not a stock" resolves to one row without a delta and eight with, derived at run time as the plan says.
- **The acceptance table's expressions exist and mean what it says.** `stocksOf` (`economy.mjs:287-294`) returns all nine,
  with population from `nationPopulation` (`:142`) and gold from the ledger; `nationYield` (`:151`) and `nationIncome`
  (`:190`) both return `{ ok, ... }` and refuse an invalid tax level rather than clamping; `nationIncome(...).income.gold`
  is net because it subtracts `nationUpkeep`'s gold (`:190-203`).
- **Food's two forms are a real fork, not decoration.** `UPKEEP` (`economy.mjs:79-82`) has a `food` key today, so the
  table's rule resolves to `nationIncome(...).income.food`; the `nationYield` fallback is the case where the engine stops
  charging food, and deciding it with `Object.hasOwn(UPKEEP, 'food')` at the call site is the right way to write it.
- **The army panel's split exists.** `recordsAt(units, playerId, tile)` and `countAt(units, playerId, tile, type)`
  (`src/core/army.mjs:57-62`) and `armyUpkeep(units, playerId)` (`:73`) are as the criterion names, and `nationUpkeep`
  folds the army into the same `upkeep.gold` as the buildings (`economy.mjs:172-188`), which is exactly why A8 asks for
  the army's own figure. Main's two requirements - the nine from `RESOURCES`/`RESOURCE_TABLE` at run time with no floor of
  a population anywhere, and the army panel from `recordsAt`/`countAt`/`armyUpkeep` rather than `nationUpkeep` - are what
  §1, §2 and §3 of the plan specify.
- **The two-row decision is justified by the numbers.** At 844x390 the strip gives the six chips 457 pixels between the
  turn box and the controls, 72 pixels each; nine in that span would be 46 pixels each, which does not hold a 12-pixel
  glyph and a label like POPULATION at 8px. Two rows is the right call; it is what the rows cost that the plan has to say.

## The objections

**O-1, major - the two-row bar breaks the strip-share assertion, and the plan does not say where the second row goes.**
A second 30-pixel chip row makes the landscape strip 90 pixels, 90/390 = 0.2308, and
`tests/adversarial/hud-screen.test.mjs:36` asserts 0.1538 with a three-point tolerance (`:62`) at `:58` - red by 4.7
points. That file is outside the Architect's path scope (A-094 is the precedent) and the plan names only
`hud-layout.test.mjs`. §4 also reads as though landscape pays nothing, which cannot be true while the send control owns the
last row.

**O-2, major - the nine-chip bar breaks T-017b's approved A3 golden test.** `tests/unit/screen-a3-diff.test.mjs:67-70`
draws at base geometry and compares byte for byte with `t017b-a3-golden-844x390.svg`; the chips come from
`snapshot.resources` inside the strip, so nine of them change that drawing whatever the geometry is, and `:73` and `:130`
fail with it. That is a criterion I ticked and Main approved, and the plan does not name the file.

**O-3, major - "the drawing does not change" is wrong, and the drawing throws.** `src/ui/draw.mjs:152` maps the six old
chip ids to glyph names and `:157` calls `glyph()`, which throws for a name it does not know (`:135-138`). Seven of the
nine engine resources have no glyph, so the first draw throws `no glyph named undefined`. The chip count is a literal six
in `src/ui/layout.mjs:371` and `:373` as well.

**O-4, minor - one invented id is missing from the plan's list, and the A2 scan's hit definition is unstated.** `money`
is a fifth UI-only id (`src/ui/snapshot.mjs:26`, `:136-146`, `src/ui/draw.mjs:152`) where the engine's resource is `gold`,
and a plain substring scan would fail on the comment at `snapshot.mjs:94` that says "the ships row".

Each objection file carries its own Reason, Evidence and Proposed fix.

## One link the code round must keep

T-017b's A7 - the one box still empty there - is verified against this task's landed tests, so A2's scan is the test I will
verify it against. That makes the scan's exhaustiveness over `src/ui/` load-bearing: it must cover the label table and any
glyph table, not only the chip list. O-3 and O-4 are where that is decided.

## What an APPROVE needs

The plan states the row plan as heights and shares at both viewports with the send control keeping its own row; names
`tests/adversarial/hud-screen.test.mjs` and `tests/unit/screen-a3-diff.test.mjs` and says what happens to each, with the
T-017b golden itself left in place; names `chipGlyphs` and the literal six; and adds `money` to the ids that leave. The
three majors are enough on their own; O-4 is small and I would not hold a round for it alone.
