# Review R-4-plan - T-017b the page listens and plays

Round: 4
Reviewer turn: PLAN_REVIEW
Candidate: `84f7b993d7`. Read at that commit and at `origin/main`, which now carries the round-4 plan, the amended
criteria and the objection responses: `plan.md`, `decisions/D-001`, `decisions/D-002`, `task.md`, `acceptance.md`, the
nine objection files, then `docs/design/game-design.md`, `docs/protocol/ai-to-ai-loop-spec.md`,
`docs/protocol/roles/reviewer.md` and the direction document D-002 cites.

Gate, run by me at this candidate: `node --test "tests/**/*.test.mjs"` -> 297 tests, 297 pass, 0 fail, 55.7 s. No file in
`src/` or `tests/` changed in this round, so this is the same tree I gated in round 3 and the number is the suite's, not
this round's evidence.

Verdict: APPROVE

The plan is now the plan the amended criteria ask for. The route is priced from the constants and the price is paid by
the rail and the map frame alone, the send control's command is the engine's own `recruit` in the parser's order, the
empty tile is defined, and the check that nothing else moved is a check that can pass and can still fail.

## What this round had to fix, and what it did

- **O-8, the blocking one: settled in the criteria, which is where it had to be settled.** Main amended A3 and A5 at
  02:36 under his authority, recorded as approval A-093, and `task.md` carries the amendment and its reason. A3 no longer
  asks for a match that could never be true; it asks for the same bytes with the switch on and off, and a diff against
  the base-commit golden that is exactly the send control's elements and the five named layout fields.
- **The plan's test 4 is restated to that and no longer offers three answers.** Step 3's second bullet drops "excluded by
  id, the rest compared whole", the "re-taken goldens" sentence is gone from the check, and test 4 is now: the same `svg`
  string with the switch on and off, plus a diff against the base-commit golden that is exactly the send control's
  elements and the strip's height, the rail's height, the rail's and the leaderboard's y and the map frame, failing on
  anything else. Those are the five fields I measured in O-8, so the criterion and the record name the same five.
- **O-9: the empty tile has a type.** D-002 now says the tie-break runs over `UNIT_TYPE_NAMES`, so an empty tile sends
  `recruit <playerId> <q>,<r> infantry 1`, and it gives the reason: `commandLine` refuses a recruit without a type and the
  demo's default selected tile is an owned tile that need hold no force. Test 6 presses twice, once on a tile holding a
  force and once on an empty one, and asserts both lines plus the refusal.
- **O-3 and O-7 are closed on Main's decision of 02:23**, and the closing responses describe the route D-001 actually
  takes. O-3's round-4 response is the correct one - the earlier "row list gains a row" text is its round-2 response and
  stays as the history of the argument, which is what those files are for.

## The amendment, checked word for word as Main asked

**A5 matches my O-8 wording verbatim**: the permitted differences gain "the send control's row in the action strip and
the space it takes from the rail and the map frame".

**A3 matches it with one substitution**: where I wrote "the drawing differs from **the drawing** at this task's base
commit", the file reads "the drawing differs from **the one** at this task's base commit". The referent is the same
drawing, the five named fields are identical, "fails on anything else" is intact, and nothing a test must assert changes.
I am approving rather than rejecting on it because a rejection at round 4 escalates the task to Main over a pronoun, and
that would cost him more than the substitution does. It is reported to him with the exact words: if he wants the record
exact, a one-line `orchestrator:` edit makes it so, and it need not cost a round.

## The reading this approval carries for test 4

A3 as amended can be met in more than one way, and the code round should not have to guess which one I will accept. This
approval carries the strongest form that satisfies the words:

1. **Inertness**: the same state and viewport drawn with `interaction: true` and `false` produce the same `svg` string.
2. **The named diff**: take the new layout, set the five fields back to the base commit's values, remove the send
   control's own elements, draw, and compare to the base-commit golden **byte for byte**. Anything the layout change did
   not cause must match exactly, which is what catches a leaked colour, label or geometry change made in both modes.
3. A weaker form - comparing the layout object's five fields and nothing else - satisfies the letter and loses that
   catch, because a drawing change made in both modes would pass it. If the code round takes the weaker form, say so in
   its report and I will judge it on what it can and cannot see.

## Criterion by criterion, at plan stage

| criterion | state | on what |
|---|---|---|
| A1 press dispatches the rectangle's command | met by the plan | steps 0-2, test 1 with the handler-removed mutation |
| A2 end turn, build, expand from a press | met by the plan | tests 2 and 3, the refusal included |
| A3 switch off draws the same bytes; the named diff | met by the plan | step 3 and test 4, as amended at A-093 |
| A4 the press geometry is the drawn geometry | met by the plan | test 5 at three sizes, asserted against `controls` |
| A5 no change beyond the permitted four | met by the plan | A5 as amended; D-001's route is the fourth |
| A6 one control sends the exact count | met by the plan | test 6, twice, plus the round trip and the refusal |
| A7 the chips tell the truth | met by verification | T-025's landed tests, named at build time |

## The four axes

**Rules correctness and determinism.** No engine rule moves and this round touches no engine file. The one engine-facing
claim is the command line, and I ran it rather than read it: `commandLine` gives `recruit P1 3,4 infantry 12` and
`parseCommandLine` gives the same object back, equal; with no unit it throws `malformed: a recruit needs a unit type`.

**Feature completeness.** Every criterion now has a test in the plan that would fail without the work, and A1's and A6's
name the mutation that must turn them red. A3's is the one I have specified the implementation of above, because it is
the one that could be satisfied vacuously.

**Performance under load.** Not this task's: one listener and one command per press, no engine step on the path.

**Record correctness.** The five named fields in A3, D-001 and test 4 are the five I measured: the strip's height, the
rail's height, the rail's and the leaderboard's y and the map frame. D-001's arithmetic holds at all three sizes - strip
30 -> 60 and 60 -> 90, rail 250 -> 220, 488 -> 458 and 453 -> 423, everything else unchanged - and its claim that the
card, leaderboard height, action bar, minimap and toast are bottom-anchored shares of `vh` is right. One cosmetic defect:
`task.md` gained a stray blank line after "## Out of scope". It changes nothing and is not worth an edit on its own.

## What the code round must show

The presses at all three sizes, the mutation that turns test 1 red, the renders before and after a press with the
provisional palette labelled, the named diff from test 4 in the form this approval carries, and the two send presses -
one on a tile holding a force, one on an empty tile - with the refusal. Nothing is announced to the owner as released
before he has tried it on his own phone.

## One record note about this commit

`agents/muse/evidence/loop-state-drift-2026-12-08.md` is the architect's round-3 evidence file and it is not on `main`;
it lives only on the candidate branch. The approval merges this branch, so I have carried that one file into this commit
rather than let the record lose it. It is the architect's text, unedited.
<<<<<<< HEAD
=======

## The exact-wording fix: declined by Main, on the record

I reported the one-word substitution in A3 to Main with both texts. He declined the correction and gave the reason:
"from the one at this task's base commit" and "from the drawing at this task's base commit" name the same thing, no test
reads the difference, and an `orchestrator:` commit to change one word would put another state push on `main` for
nothing. So the substitution stays, and it stays as a seen and decided deviation rather than an unnoticed one.

His ruling on the reading of test 4 stands with it: inertness first, then the named diff by setting the five fields back
to their base values, removing the send control's own elements, drawing, and comparing the rest to the base-commit
golden byte for byte. The weaker form - the five layout fields and nothing else - is a fail, and it is a fail he will
back if it reaches him.

## The adversarial strip-share assertion, re-baselined (reviewer's own file)

`tests/adversarial/hud-screen.test.mjs` carried the mockup's strip share, 0.077 at 844x390, in the table that takes its
numbers from `task.md` rather than from the code. A5 as amended at A-093 permits the send control's row, and D-001 pays
for it with 30 pixels of strip height in landscape, so that one number had to move and the test could not have passed at
the candidate: the check that should have caught the contradiction was the one carrying it. Main ruled the fix on
2026-12-08: re-baseline that single assertion, in this file, to what the amended criterion permits.

What changed: the strip's height share goes from 0.077 to **0.1538** (60/390), the tolerance stays three points, and
every other entry in the table is untouched - the rail is width-only and the leaderboard, card, minimap, toast and action
bar do not move. The test's title now says that its strip entry is the criterion's number and not the mockup's, so a
reader is not told the mockup asked for 15.4%.

What keeps it honest, which is the condition Main set: the assertion is bound to the number, not to what the code draws.
Run at `main` before the layout change it **fails** - `strip height: 7.69% of the screen, the mockup has 15.4%` - and it
fails again if the strip grows to 90 pixels (23.08%) for any reason other than the send control's row. It is red on
`main` from this commit until the taller strip lands, which is the transient Main accepted by asking for it now rather
than after the architect submits.
>>>>>>> a16bd6f (review(T-017b): re-baseline the adversarial strip share to A5 as amended (0.1538 at 844x390), other shares untouched)
