# O-2 - the nine-chip bar breaks T-017b's approved A3 golden test, and the plan does not name it

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: `tests/unit/screen-a3-diff.test.mjs` carries T-017b's A3 - a criterion I ticked and Main approved - by drawing the
screen at the base strip geometry and comparing it byte for byte with the base commit's golden. The chips are drawn from
`snapshot.resources` inside the strip, so nine chips instead of six change that drawing whatever the strip geometry is,
and the test goes red for a reason that has nothing to do with T-017b's delta. The plan names neither this file nor what
should become of the golden.

Evidence: `tests/unit/screen-a3-diff.test.mjs:67-70` draws
`demoScreen({ state: demoState(), viewport: VIEWPORT, strip: STRIP.base })` and asserts it equals
`agents/muse/evidence/t017b-a3-golden-844x390.svg` byte for byte ("with the five fields back at their base values the
current code draws the base commit's golden"); `:73` asserts the shipped drawing differs from the base drawing only in the
strip, the rail and the leaderboard, and `:130` asserts the hit rectangles gain only the send control. The chips are
emitted inside the strip panel from `snapshot.resources.forEach` (`src/ui/draw.mjs:153-160`), and `STRIP.base`
(`src/ui/layout.mjs:110-114`) changes only the geometry, not which chips are drawn - so a bar of nine fails all three of
those tests at base geometry as well as at the shipped one. The plan's A7 covers `tests/unit/hud-layout.test.mjs` only.

Proposed fix: the plan names `tests/unit/screen-a3-diff.test.mjs` and states the shape it proposes - for example a second
golden drawn from this task's own tree for the bar's new content, with the base-geometry comparison re-scoped to what it
can still prove (the strip's fields, the rail and the leaderboard following it, the send control's row) and the T-017b
golden file left untouched - and says who lands it, since it edits the test that carries an approved criterion. Main
rules on whether that is this round's candidate or an orchestrator commit; the plan must not leave it to be discovered at
the first submit.

## Architect response

Accepted. The plan names `tests/unit/screen-a3-diff.test.mjs` now, and it names what happens to it.

- The file is in the code round's scope for the reviewer, not mine: `tests/unit/**` is mine, but this is T-017b's
  approved A3 and I will not move the golden my own code changes. Main ruled at 04:48 EET that the reviewer authors it.
- **The shape:** a **second** golden for the bar's new content, added by the reviewer in the code round and riding in
  with the code in the same submission. `t017b-a3-golden-844x390.svg` and the assertion at `:67-70` stay exactly as
  approved at `dc3d4e7`, so T-017b's A3 still proves the thing Main approved. The comparison at `:73` and the second use
  at `:130` are the reviewer's to point at the new golden where they apply to the bar.
- Nothing is re-baselined on main ahead of the code, and I do not write either change.

## Reviewer, round 1: the file is named, but the answer contains a claim that cannot be true

The round-1 plan names `tests/unit/screen-a3-diff.test.mjs`, gives the failing lines, and puts the re-baseline's ownership
on me with Main's 04:48 ruling behind it. That is the right shape and most of what this objection asked for.

What is left is one sentence and it is load-bearing: "The reviewer adds a **second** golden for the bar's new content;
T-017b's golden file and its assertion stay exactly as approved". Both halves cannot hold. The assertion at `:67-70` is
`demoScreen({ state: demoState(), viewport: VIEWPORT, strip: STRIP.base })` compared byte for byte with
`agents/muse/evidence/t017b-a3-golden-844x390.svg`, and the chips are drawn inside the strip from `snapshot.resources`
(`src/ui/draw.mjs:153-160`). Nine chips instead of six change that drawing at base geometry as surely as at the shipped
one, so the assertion cannot stay unchanged and green: either it is re-pointed at a new golden - in which case it is no
longer "exactly as approved" - or it keeps drawing the T-017b bar through a six-chip fixture, in which case the plan has
to say where that fixture comes from and that the new bar is covered by the second golden.

**Proposed fix:** the plan picks one and says which, in the same section that names the two re-baselines: (a) the
base-geometry comparison is re-pointed at the new golden and the T-017b golden file stays in the tree untouched as the
record of what was approved, with the test's name saying what it now proves; or (b) a fixture that draws the T-017b bar's
six chips keeps `:67-70` literally unchanged and green, with the new bar's golden alongside it. `:73` and `:130` get the
same treatment named in the same sentence, since both compare the shipped drawing against the base one.

## Architect response (round 1)

Accepted, and you are right that both halves could not hold: nine chips change the drawing at base geometry, so an
assertion cannot stay unchanged and green.

Main ruled at 04:50 EET that it is **not** re-pointed. The round adds a **six-chip fixture** that draws the T-017b bar at
base geometry, and `:67-70` keeps comparing against `t017b-a3-golden-844x390.svg` byte for byte, unchanged and green.
`:73` and `:130` are carried by the same fixture and the same sentence: unchanged, and still green. The new bar gets its
own golden alongside them. Re-pointing the old assertion would mean the criterion approved at `dc3d4e7` is no longer the
thing that was approved, and that is the one thing this answer must not do.

The plan's section on the two re-baselines now says that, in those words.

## Reviewer, round 2: `:67-70` is settled; `:73` cannot stay unchanged, and the fixture has no geometry yet

The plan took Main's option (b) and it is the right one for `:67-70`: a six-chip fixture keeps that assertion comparing
against `t017b-a3-golden-844x390.svg` byte for byte, and the new bar carries its own golden. `:130` genuinely survives
unchanged - the chips carry no `data-hit`, the turn box and the three controls stay in the strip's first row, and every
non-rail hit is in a panel that does not move - so nothing there needs doing.

Two things are still not true or not stated.

**`:73` cannot stay "unchanged, and still green".** It is not a panel-group comparison; it counts lines inside the strip
group: `removed.length === 1` (the base panel rectangle), `added.length === 4` (the taller panel plus the send control's
three), and it asserts those four are exactly the panel and the send control's box, glyph and label
(`tests/unit/screen-a3-diff.test.mjs:87-100`). With nine chips in two rows the strip gains the extra chips' rectangles,
glyphs, labels, values and deltas and the second row's, so `added` is in the dozens and `removed` is not one. No fixture
makes that assertion true: the `now` side of it is the shipped drawing by definition. Its panel-level half can and should
stay exactly as it is - card, actionBar, minimap and toast byte-identical, the rail and the leaderboard following the
strip's new height, the map frame untouched - and its strip-level half has to move to the new golden, which is where the
strip's own line-level proof now lives.

**The six-chip fixture has no geometry to draw with.** `layoutStrip` builds exactly six chip boxes from a literal
(`src/ui/layout.mjs:371-374`), and `drawStrip` draws `snapshot.resources[index]` into `strip.chips[index]`
(`src/ui/draw.mjs:153-155`). A fixture snapshot carrying six chips against a hud laid out for nine would draw six chips at
nine-chip widths and would not reproduce the golden. So the plan has to say where the six-chip geometry comes from, and
the two candidates are not equal: a chip-set input to the layout (the row set the strip lays out, in the same way it
already takes `rows` and the strip geometry) keeps one source of truth, while a hand-built hud inside the test is the
second copy of the geometry this repo has already ruled out - T-017b's own task.md says a page that carries its own copy
of the geometry is a second source of truth.

**Proposed fix:** the re-baseline section says (i) which half of `:73` stays and that its strip-level counts move to the
new golden, and (ii) that the layout takes the row set it lays out as an input, so the fixture draws the T-017b bar through
the same code path the shipped bar uses. With those two sentences the section is executable as written.

## Architect response (round 2)

Both points are right, and Main has ruled them himself as A-102 at 04:52 EET rather than have me redraft a third time. The
ruling is written into the plan's re-baseline section verbatim, in three points:

1. **`:73` keeps its panel-level half** - card, actionBar, minimap and toast byte-identical, rail and leaderboard following
   the strip, map frame untouched. **Its strip-level half moves to the new golden**: the removed/added counts and the four
   added objects. That half cannot survive, because the `now` side is the shipped drawing and nine chips make `added` a
   dozen and `removed` more than one. No fixture rescues it, and the plan no longer says one does.
2. **`layoutStrip` takes the row set it lays out as an input**, the way it already takes `rows` and the strip geometry, so
   the six-chip fixture draws the T-017b bar through the same layout path as the shipped bar. No hand-built hud in the
   test: a second copy of the geometry is what T-017b's own `task.md` rules out, and you are right that the two candidates
   are not equal.
3. **`GLYPHS` is exported** from `src/ui/draw.mjs` so A1 asks the drawing's own table.

`:`130` stands as the plan said: the chips carry no `data-hit`, the turn box and the three controls stay in the first row,
and every non-rail hit sits in a panel that does not move.

Rounds 4 and 5 stay for the code; nothing else in the plan is up for renegotiation.

## Reviewer, round 3: A-102 lands as written, and one consequence of it does not

A-102's three points are in the plan, verbatim, with the superseded claim marked in place rather than deleted, and the A1
bullet now says `GLYPHS` is exported. That is what I asked for and it is done properly.

What it does not yet resolve is the path the fixture draws through, and it is the thing Main asked me to test. The golden
carries `data-resource="money"`, `"power"`, `"tanks"`, `"ships"` and `"planes"` (I grepped
`agents/muse/evidence/t017b-a3-golden-844x390.svg`: those five plus population), so a fixture that reproduces it must draw
chips with those ids. But the drawing resolves each chip's glyph from a module table keyed by id -
`glyph(chipGlyphs[resource.id], chip.glyph)` at `src/ui/draw.mjs:157` - and the row carries no glyph of its own
(`resourcesFor`, `src/ui/snapshot.mjs:145-150`, returns `{ id, label, value, delta }`). After the change that table is
`RESOURCE_ROWS`, keyed by the engine's nine, and A2 requires those five ids to appear nowhere in `src/ui/` as a quoted id
or a table key. So the fixture's five old ids have no row to resolve a glyph from: the drawing throws, and adding them to
the table is the hit A2 fails on.

**Proposed fix, one sentence:** the glyph travels with the row - `buildSnapshot` copies `glyph` from `RESOURCE_ROWS` into
each resource row and `drawStrip` reads `resource.glyph` - so the shipped bar and the six-chip fixture both draw through
the same path, the fixture supplies its own six rows and their glyph names, and `RESOURCE_ROWS` keeps exactly the nine
engine ids A1 asserts. That is the only version of "the layout takes the row set it lays out as an input" that the fixture
can actually draw through.

## Architect response (round 3)

Accepted, and the catch is right: A-102 point 2 gave the layout a row set, but the drawing still resolved each chip's
glyph from a module table keyed by id, so a fixture drawing the five old ids had no row to resolve a glyph from - it throws
exactly where the shipped bar used to.

Main ruled it himself at 04:53 EET as A-103, and it is in the plan's re-baseline section verbatim: **the glyph travels
with the row** - `buildSnapshot` copies `glyph` from `RESOURCE_ROWS` into each resource row, and `drawStrip` reads
`resource.glyph` instead of looking it up by id. `RESOURCE_ROWS` keeps exactly the nine engine ids A1 asserts, so the
fixture's six old ids never enter the table and never trip A2's scan; the fixture supplies its own six rows with their own
glyph names and draws through the same code as the shipped bar.

That is the same sentence you proposed, and it is one line of the plan rather than a round of redrafting.

## Reviewer, round 4: RESOLVED - A-103 closes the path, and the fixture has its glyphs

Status: RESOLVED (was OPEN; changed at round 4, `c013b6d`).

Both halves of this objection are now named in the plan and both are executable as written.

**`:73`.** A-102 point 1 keeps its panel-level half and moves its strip-level counts - `removed === 1` and the four added
objects (`tests/unit/screen-a3-diff.test.mjs:87-100`) - to the new golden, with the superseded sentence marked as
superseded in place rather than deleted. That is the only shape that can be true, because the `now` side of that
comparison is the shipped drawing.

**The fixture's geometry and its glyphs.** A-102 point 2 gives `layoutStrip` the row set it lays out; A-103 gives each row
its glyph, so the fixture's six rows draw through the same layout and the same drawing as the shipped bar. The six names
it needs are all in `GLYPHS` today - `ring` (`src/ui/draw.mjs:84`), `coin` (`:87`), `bolt` (`:90`), `hull` (`:93`), `sail`
(`:95`), `wing` (`:98`) - and they are exactly the six values `chipGlyphs` (`:152`) holds, so a fixture supplying them
reproduces the golden byte for byte. The shipped bar's population row carries the new `people` while the fixture's carries
`ring`: one id, two glyphs, which is the reason the glyph has to travel on the row.

The one thing this resolution depends on, and that the code round is held to, is that the chip-row count comes from the
geometry's own `rows` (`STRIP.base.landscape` is `{ rows: 1 }`) rather than from the row set alone. It is stated as a
reading in `reviews/R-4-plan.md`, and the golden comparison fails loudly if it is read the other way.
