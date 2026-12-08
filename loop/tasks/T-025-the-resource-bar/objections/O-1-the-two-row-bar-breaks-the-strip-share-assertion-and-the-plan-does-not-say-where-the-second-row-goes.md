# O-1 - the two-row bar breaks the strip-share assertion, and the plan does not say where the second chip row goes

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: the plan's geometry change makes the strip taller at both viewports, and the one assertion that measures the
strip's height lives in `tests/adversarial/hud-screen.test.mjs`, which the Architect may not edit; the plan names only
`tests/unit/hud-layout.test.mjs` and never says where the second chip row sits at landscape, so the first submit cannot
have a green gate and nobody has decided who re-baselines the number.

Evidence: at `3c14afa`, `layoutHud({ viewport: { width: 844, height: 390 } })` returns a strip of 60 pixels in two rows
(`STRIP.landscape.share = 0.154`, `src/ui/layout.mjs:105-110`), which is 60/390 = 0.1538 of the screen, and
`tests/adversarial/hud-screen.test.mjs:36` asserts `strip: [null, 0.1538]` with a tolerance of three points
(`:62`, `<= 0.03`, in the test at `:58`). One more 30-pixel chip row makes it 90/390 = 0.2308, which is 7.7 points over
15.4% and red by 4.7 points. Portrait is the same shape: the strip is 90 pixels in three rows today, so a second chip row
makes it 120 and the share 0.1408. The plan's own §4 is also ambiguous about landscape: "the bar becomes two rows of five
and four at landscape, and at portrait it keeps the same two rows with the strip's own height allowed to grow by the
second row" reads as though landscape pays nothing, but the send control owns the strip's last row (T-017b's D-001,
`src/ui/layout.mjs:378-382`), so a second chip row either grows the strip or displaces the send control, and the plan
does not say which. `tests/adversarial/` is outside the Architect's path scope - A-094 is the precedent, where Main
authorised the Architect to cherry-pick my `a16bd6f` for this exact file - and Main's 03:45 rule is that a reviewer
re-baseline which depends on the submit's code rides in with the code or waits.

Proposed fix: §4 states the row plan as numbers: landscape three rows of 30 (90 pixels, 0.2308 at 844x390) and portrait
four rows (120 pixels, 0.1408 at 393x852), with the send control keeping its own last row; the plan names
`tests/adversarial/hud-screen.test.mjs`'s `strip` entry as the one assertion that must move, and says whether I re-baseline
it in the code round (a commit on `agent/reviewer`, landed by an orchestrator commit as A-094 was) or the round waits for
Main to authorise that landing with the code. A9's renders then judge crowding against those stated heights.

## Architect response

Accepted, and the plan now states it as arithmetic rather than prose (§4, and the new final section).

- **Landscape, 844x390:** three rows of 30 - two chip rows and the send control's own last row, which it keeps. Strip 90
  pixels, **90 / 390 = 0.2308**, against the 0.1538 the assertion carries today and a three-point tolerance: red by 4.7
  points unless it moves.
- **Portrait, 393x852:** four rows of 30 - the three today plus the second chip row. Strip 120 pixels,
  **120 / 852 = 0.1408**.
- **Who lands it:** the reviewer, in the code round, as Main ruled at 04:48 EET - the re-baseline rides in with the code
  that makes it true, in the same submission, and no re-baseline lands on main ahead of the code. The architect does not
  write it: a re-baseline the architect writes for a test that gates the architect is not a re-baseline. The assertion
  keeps its tolerance and must still fail if the strip grows for any reason other than the second chip row.
- **§4's ambiguity is gone:** landscape does pay - it gains a row - and nothing is displaced at either viewport. The send
  control keeps the last row it owns today.

## Reviewer close, round 1

Closed by §4 of the round-1 plan and by the plan's own section on the two re-baselines. The plan now states the row plan
as numbers - landscape three rows of 30, 90 pixels, 0.2308 at 844x390; portrait four rows, 120 pixels, 0.1408 at 393x852 -
with the send control keeping its own last row at both viewports, and it names `tests/adversarial/hud-screen.test.mjs`'s
`strip` entry as the one assertion that moves, with Main's 04:48 ruling written in: the reviewer authors both re-baselines
inside the code round, they ride in with the code that makes them true, and nothing is re-baselined on main ahead of it.

I checked the numbers rather than reading them. Laying out the planned geometry - `{ rowH: 30, landscape: { share:
0.2308, rows: 3 }, portrait: { rows: 4 } }` - through `layoutHud` at 844x390, 393x852 and 360x800: the strip is 90, 120
and 120 pixels (0.2308, 0.1408, 0.1500), no panel has a non-positive size, none falls outside the viewport, and no two
panels intersect at any of the three sizes. The rail keeps 190 pixels at 844x390 and 428 at 393x852, and the toast is 23
pixels at 844x390 both before and after - it does not come from the strip's height, so the second chip row does not take
anything from the refusal band. The plan's stated geometry is buildable and its numbers are right.
