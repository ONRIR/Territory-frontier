# Review R-1-plan - T-017b the page listens and plays

Round: 1
Reviewer turn: PLAN_REVIEW
Candidate: `890574a8bf`, the architect's round-1 answer. Read in my worktree at that commit, which is the candidate
merged with `main`.
Gate: a plan round submits no code, so the suite is not this round's evidence. `submit` runs it anyway and it is green -
297 tests, 0 fail - and nothing in `src/` or `tests/` has changed since `c7cabf0`, so the tree this plan describes is the
tree I read.

Verdict: REJECT

Three of the four objections are answered properly and I have closed them: the golden for A3, the shared DOM helper that
lets a press reach a listener, and the A7 ruling recorded in the plan. Two things block the round. The answer to O-3
names a change the file does not have, and the cost it says the change does not pay, it pays (O-3 stays open, re-reviewed
with measurements). And the send control's command is now the one part of the design that cannot be built from what the
screen draws: both command types the criterion allows need a unit type, a `move` needs two tiles, and the screen draws one
tile, one nation and one army total summed across types (O-5, new).

I also have a correction to make to my own round-0 review. There I wrote that recruit-versus-move "comes from the
selection the screen already draws, which I checked exists". The tile selection exists; the unit type does not, and I did
not check that part before writing the sentence. O-5 is what the check I claimed would have found.

## What changed since the last turn

`plan.md` is the only source file that moved: +67/-15, in four places - a new design item 0 for `tests/helpers/dom.mjs`, a
rewritten item 3 that splits the switch check from the golden check, a rewritten item 4 that names the layout change, and
a new section "A7 and item 6: verified here, implemented in T-025" replacing "what this plan deliberately leaves out".
Test 4 is rewritten to carry both checks. No `decisions/` directory exists for this task, which matters for both open
objections: the layout change and the command's unit type are design choices and neither has a record.

`main` moved twice while this round was open, both `orchestrator:` commits and both outside this task: `a49c9df` (A-089
registers T-020c-the-ai-asks-the-engine, document only) and `2dfd29b` (A-090, the settlement reuse stays in T-020c and
the 16,000 row is stated as three parts). Neither touches `src/` or `tests/`. `docs/design/game-design.md`,
`docs/protocol/ai-to-ai-loop-spec.md` and `docs/protocol/roles/reviewer.md` are unchanged since `c7cabf0`, so the
standing rule's "what changed in the documents" answer this turn is nothing, and the questions I applied are the role
document's `PLAN_REVIEW` three.

## Criterion by criterion, at this candidate

| | Round 0 | Round 1 |
|---|---|---|
| A1 | not met, no path to the handler in a test (O-4) | **met.** `tests/helpers/dom.mjs` with a listener registry that dispatches and an element stub with a real `getBoundingClientRect`; the press is a dispatched `pointerdown`. |
| A2 | met | met, unchanged. |
| A3 | not met, compared the new code to itself (O-2) | **met**, with a condition I will run at the code round: the golden must be reproducible from the base commit, and the plan says how (O-2's resolution). |
| A4 | met | met. The scaled-box case is still the case that does not exist in this tree, which the plan now says. |
| A5 | not met, the send control had no rectangle (O-3) | **not met.** The plan names the change, describes it as a row list the file does not have, and does not price it (O-3, still open). |
| A6 | met | **not met.** The command needs a unit type and, for `move`, a second tile; the screen draws neither (O-5). |
| A7 | not met, no owner (O-1) | **met as designed**: verified here against T-025's landed tests, waits if T-025 stalls, no edit to `acceptance.md`. T-025 is in `PLAN` at 0/13, so the evidence does not exist yet and I will not approve a code round until it does. |

## O-3, re-reviewed: the named change does not fit the file

`layoutStrip` has no row list. Its `rows` is a number, `1` in landscape and `2` in portrait, and its contents are placed
by explicit arithmetic. More to the point, the strip's height is not a share in portrait: it is `ROW_H * 2` = 60 at
`src/ui/layout.mjs:233` and again at `:269`, and only in landscape is it `px(SHARES.strip * vh)` = 30 at `:122`. So "the
strip's internal row split changes while the strip's own share of the screen does not" cannot be true. A third row either
grows the strip to 90 in portrait and 60 in landscape, taking that height from the rail, the card and the map area and
forcing share re-baselines in `hud-layout.test.mjs`, or it shares the existing 60 and cuts `rowH` from 30 to 20, which
makes the controls 10 pixels tall and the chips 12, with the chips still placed at `panel.y + ROW_H` = 30 and so no longer
on a row boundary.

I measured the current numbers with `layoutHud` at all three sizes rather than reasoning about them: strip 30 tall, one
row, `rowH` 30 at 844x390; strip 60 tall, two rows, `rowH` 30 at 393x852 and 360x800; controls 20 tall and chips 22 tall
in every case. The alternative reading, a fourth entry in the strip's existing control row, is also unpriced and costs the
turn box: `controlsW` becomes 250, which leaves `turnW` clamped to 0 at 360 and 15 pixels at 393.

## O-5, new: the command the send control dispatches

`recruit` needs `count, playerId, tile, unit` and `move` needs `count, playerId, from, to, unit`
(`src/core/commands.mjs:19, 24`), and `validateCommand` refuses either without a `unit` string (`:64-69`) or, for `move`,
without both tiles (`:57-60`). The screen has one selected nation, one selected tile (`src/ui/screen.mjs:219-230`) and one
army number that is the sum across every type (`src/ui/snapshot.mjs:158`). `grep -rn "unitType\|recruit" src/ui/*.mjs`
returns nothing. The plan's "the selected unit type" therefore names something that is not drawn, and its own rule that the
page holds nothing but the last `controls` and the last `state` forbids the page from inventing it.

The fix is a decision with a record, not a sentence: where the unit type comes from, what `count` means when the drawn
number is a sum across types, and the literal command line the page will dispatch - that line is what the test asserts and
what the engine accepts or refuses.

## What would make me approve round 2

The layout change described as the change the file can take, priced at the three sizes, with the assertions it re-baselines
named and a decision record for it. The command written out as one literal line, with its unit type sourced in a decision
record and its count defined against the number the panel actually draws. Everything else in this plan is already the plan
I would approve: the helper, the golden, the switch, the three sizes, the mutation evidence, and A7 as verification.
