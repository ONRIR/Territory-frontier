# R-4b - T-017b, the round-5 plan for O-10

Task: T-017b-the-page-listens-and-plays
Round: 4 of 5 (plan round; the plan was approved at R-4-plan on `13cdbbe`, and this file is the second plan review
of round 4 - the round counter did not move, because the only thing that moves it is a REJECT)
Candidate: `7e2995ec39` (`origin/agent/architect`), reviewed in a detached worktree at that commit
Gate run by me at the candidate: `node --test "tests/**/*.test.mjs"` - **318 pass, 0 fail**

Verdict: APPROVE

Main's decision on the round-4 escalation was CHANGES_REQUESTED on O-10 only. The plan now carries a "Round 5 - the fix
O-10 asks for" section, and it is the fix he asked for, in the place he named, with the evidence I can check.

## What changed since R-4-plan

`plan.md` gained 44 lines and nothing in the earlier rounds was reopened: A7 stays T-025's, A2/A6 are touched only where
O-10 is about the refusal, and the section says so. `docs/design/game-design.md` and
`docs/protocol/ai-to-ai-loop-spec.md` are unchanged since `17eda59`, so nothing in the starting documents moved under
this round.

## The plan, against O-10

- **The surface is the toast band.** `buildSnapshot` takes a `notice` and writes it into the toast's two existing text
  slots; `drawState` passes it through; `demoScreen` turns the step's first refusal into `{ title: 'REFUSED', detail:
  reason }`. With no notice the band reads what it always read, so the initial drawing is untouched - which is why A3's
  golden and its named diff survive the fix, and the plan says exactly that.
- **The assertions are presses, not calls.** A2's refused build and A6's refused send are asserted through a dispatched
  `pointerdown` on the control's own centre, reading the toast out of the SVG the page was given. That is the shape
  O-10 was raised for; `screen.press(command)` no longer appears in either refusal test.
- **The drawn reason is the engine's own.** Both tests ask the engine first, on a second state built the same way,
  because `step` advances its argument in place (T-014's O-12); the test asserts the engine refused at all before it
  asserts anything about the drawing, so it cannot pass on a page that invented a string or on a press that never fired.
- **The band is transient.** A new test presses an unaffordable build, then the turn control, and requires `TURN n` back
  in the band. A refusal that sticks to the page's only news surface fails it.
- **One existing assertion is rewritten, and it is named.** T-016's O-13 asserted "a refused command moves nothing but
  the turn", which O-10 makes untrue on purpose. The replacement keeps the strong form: outside the toast band, with the
  printed turns blanked, the drawing before and after a refused press is byte-identical; exactly one printed turn
  disappears and it is the toast's own; every remaining printed turn advanced by exactly one; and the band carries
  `REFUSED` and the engine's reason. That is a check that describes the new thing, not an exemption for it.

## What I ran myself at this candidate

- **The gate**: 318 pass, 0 fail, in a detached worktree at `7e2995e` (the candidate carries the code as well as the
  plan, so the code round will judge it; this round judges the plan).
- **The refusal is drawn, and it fits.** I mounted the page at 844x390 and 360x800 with a ledger holding nothing,
  dispatched a `pointerdown` at `build-city`'s centre, and read the drawing: the toast carries `REFUSED` and
  `p1 cannot pay 30 more gold`, the text is fitted to 128.96 pixels from x=679 inside the toast box (675..844 at
  844x390, 180..360 at 360x800), and I rendered both and looked at them. The band reads as the game's news line, the
  strip still prints `TURN 13`, and nothing else on either drawing moved.
- **Both mutations bite, as the plan claims.** Removing `target.addEventListener('pointerdown', onPress)` from
  `src/ui/input.mjs` turns 8 of the 11 press tests red (the 3 that stay green are the pure geometry ones, as they should
  be). Changing `PANEL` in `src/ui/draw.mjs` from `#101a22` to `#ff00ff` turns the A3 golden test red and leaves
  `tests/unit/palette.test.mjs` green - which is what the round's mutation record says, in those words, rather than
  claiming both go red.
- **My own adversarial test fired at this candidate, as it should.** `tests/adversarial/t017b-press-parity.test.mjs`'s
  third test asserted that a refused press leaves exactly the drawing its state produces - the old A2 wording. The fix
  makes that untrue by design, so I re-baselined my own file to describe the new thing: outside the toast band the two
  drawings are byte-identical, the pressed page's band says REFUSED and why, and the same state drawn from scratch says
  the turn again, so a band that always said REFUSED cannot pass. It is green at this candidate and red when I remove
  the notice from `demoScreen`.

## Named risks for the code round

- The notice and the match-result banner both write to the toast. `drawResult` draws its own group, and no reachable
  demo state has a result and a refusal at once; if the code round changes that, the interaction needs its own check.
- A reason longer than the engine's current ones is fitted by `textLength` rather than truncated, so it will squeeze
  rather than overflow. That is the drawing's existing rule and I verified it holds for the strings the engine emits
  today.

Nothing in this round is a reason to reject the plan, and the code that came with it is where O-10 asked it to be. The
code round's bar is unchanged: the gate at whatever tip is submitted, the golden drawn from `13cdbbe`'s own source, both
mutations red, the five fields and nothing else at three sizes, and A7 still empty until T-025 lands.
