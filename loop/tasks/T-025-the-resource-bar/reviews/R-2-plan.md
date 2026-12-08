# R-2-plan - T-025, the plan round, round 2

Task: T-025-the-resource-bar
Round: 2 of 5 (plan)
Candidate: `e45838123b` (`origin/agent/architect`), plan and the two answers on main at `d3c53c2`, reviewed in
`.worktrees/reviewer`
Gate: no code in this round; nothing here touches `src/` or `tests/`.

Verdict: REJECT

One objection left, and it is a paragraph: the plan says `tests/unit/screen-a3-diff.test.mjs:73` stays unchanged and green,
and it cannot, and it does not say where the six-chip fixture's geometry comes from. O-3 is closed, and closed properly -
the seven new shapes are in the plan as shapes with A1 asking the drawing's own table.

Evidence: `tests/unit/screen-a3-diff.test.mjs:73-100` and `:130-160` read at this candidate, `src/ui/layout.mjs:338-341`
and `:371-374`, `src/ui/draw.mjs:82-138` and `:153-160`, and the plan's new §6 and re-baseline section read line by line.

## What changed since my last turn

Read at this candidate: `plan.md`'s round-2 delta (the A1 assertion, the re-baseline section's second item, and the new §6
with the nine-glyph table), both remaining objections and the Architect's answers, `task.md` and `acceptance.md` (unchanged
again - no criterion word moved), then the two starting documents and `docs/protocol/roles/reviewer.md`. There is still no
`decisions/` directory for this task.

## O-3 is closed, and Main's question has a clean answer

Main asked whether the seven new shapes are in the plan as shapes or only as names. They are shapes: §6 names the nine
glyphs, says which two reuse an existing path (gold on `coin`, energy on `bolt`) and gives each of the seven new ones the
thing it draws - two heads over a shoulder line, an ear of wheat on a stalk, a trapezoid ingot in three-quarter view, a
faceted shard, a barrel with two hoops, a nucleus with one orbit ring, a conical flask with a neck - one path each in the
12-pixel box, no new colour. And A1 no longer asks the row about itself: it asserts `Object.hasOwn(GLYPHS, row.glyph)` for
all nine against the drawing's own table, so a name with no path behind it fails the gate instead of throwing at first
draw. That is the same discipline as A4 deriving its expectation from `RESOURCE_TABLE`.

One mechanical consequence, recorded in the objection's close rather than as a new objection: `GLYPHS` is module-local
today (`src/ui/draw.mjs:82`), so the round has to export it for A1's assertion to ask it. One line, in a file the round is
already editing, and not worth a round of its own.

## O-2 is open, on two points that are both about executability

The plan took Main's option (b), which is right for `:67-70`, and `:130` genuinely survives: the chips carry no `data-hit`,
the turn box and the three controls stay in the strip's first row, and every non-rail hit sits in a panel that does not
move. So nothing there needs doing, and the plan is right to say so.

**`:73` cannot stay unchanged.** It is not a panel-group comparison - it counts the strip group's lines and asserts
`removed.length === 1` and `added.length === 4`, then that those four are the taller panel rectangle and the send control's
box, glyph and label (`:87-100`). Nine chips in two rows add every extra chip's rectangle, glyph, label, value and delta
plus the second row's, so `added` is in the dozens and `removed` is not one. No fixture rescues that assertion, because the
`now` side of it is the shipped drawing by definition. Its panel-level half - card, actionBar, minimap and toast
byte-identical, rail and leaderboard following the strip's new height, the map frame untouched - stays exactly as it is and
keeps proving what it proves; its strip-level half moves to the new golden, which is where the strip's line-level proof now
belongs.

**The fixture has no geometry to draw with.** `layoutStrip` builds six chip boxes from a literal
(`src/ui/layout.mjs:371-374`) and `drawStrip` draws `snapshot.resources[index]` into `strip.chips[index]`
(`src/ui/draw.mjs:153-155`). A six-chip snapshot against a nine-chip hud draws six chips at nine-chip widths and does not
reproduce the golden. The plan has to say where the six-chip geometry comes from, and the two candidates are not equal: a
row-set input to the layout - the chips it lays out, in the same way it already takes `rows` and the strip geometry - keeps
one source of truth, while a hand-built hud inside the test is the second copy of the geometry T-017b's own task.md rules
out.

## What an APPROVE needs

Two sentences in the re-baseline section: which half of `:73` stays and that its strip-level counts move to the new golden;
and that the layout takes the row set it lays out as an input so the fixture draws the T-017b bar through the same code path
as the shipped bar. Everything else in this plan is settled and verified across three rounds: the nine rows from
`RESOURCES`, the acceptance table's expressions called rather than re-derived, the army split, the geometry with its shares
laid out at three sizes, the ownership of both re-baselines, and the glyph table with its seven shapes.
