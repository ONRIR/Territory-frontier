# O-2 - the nine-chip bar breaks T-017b's approved A3 golden test, and the plan does not name it

Status: OPEN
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
