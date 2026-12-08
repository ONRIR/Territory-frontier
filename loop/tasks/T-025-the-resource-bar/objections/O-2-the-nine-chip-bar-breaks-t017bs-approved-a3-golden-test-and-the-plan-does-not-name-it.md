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
