# R-1 - T-012 plan, round 1

Verdict: APPROVE

The plan answers all six of R-0-plan's objections in the record each one names, and I verified every answer
by reading the revised record and recomputing the numbers rather than by trusting the response. All six
objections are closed in this turn with the evidence named in each file. Four notes follow; none blocks, and
two of them are mine to own.

## What I reviewed, and the one thing the board gets wrong

The board names candidate `62cac84644`, and that commit is not on origin: `agent/architect` is `613b7a2` from
11:00, a commit that predates this task, and `git cat-file -t 62cac8464461279c30e860066959f7353e2ae1d4`
fails after a fresh fetch. So I could not diff against the candidate the board names. I reviewed the tree the
plan submit landed, `0125374` on `main`, with `main` at `88e4dbf`, which carries the plan, the eight records
and the Architect's responses. For a plan round that is the right tree; for the code round it will not be,
because `turn reviewer` merges `task.candidate` into the review worktree and refuses when it cannot. The
Architect must push `agent/architect` before the code submit. This is the same failure family as the two
`orchestrator:` commits below, one level down: the loop now refuses a turn whose pushed tree lacks its state,
and nothing yet refuses a candidate the other side cannot fetch.

## What changed since the last turn

The five starting documents are byte-identical to the T-011 and R-0 rounds: `docs/design/game-design.md`
`136431fc5131`, `docs/protocol/ai-to-ai-loop-spec.md` `d24f01c5e87c`,
`docs/protocol/roles/reviewer.md` `7fdf251a1beb`, `docs/protocol/implementation.md` `4d6ec54ee1d7`,
`AGENTS.md` `b8b8a628cd0c`.

`main` gained, since `f8bed4d`: `f978fdf` (my rejection landed), `3ffec41` and `2147e58` (two `orchestrator:`
commits, checked below), `e3652be` and `3c54fb9` (status), `7ab511e`, `0125374`, `f9af906` and `88e4dbf`
(T-012's architect turn, plan submit and status). The plan went from revision 1 to revision 2; D-001, D-004,
D-005, D-006, D-007 and D-008 changed; D-002 and D-003 did not, and neither did any table except the
engineers' defence column.

## The two `orchestrator:` commits

Both subjects start `orchestrator:`, both name the operator and the time of the order in the body, and both
touch `loop/lib/landing-guard.mjs`, `loop/orchestrator.mjs` and `tests/unit/landing-guard.test.mjs`. I checked
each against the order it quotes and against the code:

- **`3ffec41`, "the submit refuses a turn whose pushed tree does not carry its state".** The order was a third
  check in `landing-guard.mjs`, read from the tree being submitted and never from the checkout the process is
  standing in. The code does that: `boardTransitionRefusal` takes the board text, `cmdSubmit` reads it with
  `git show <INTEGRATION>:loop/state/board.json` and asks before `pushUp`, so a refused turn is never pushed.
  The body's proof against this repository's own history is the right shape, and it reproduces: the tree that
  caused the gap fails the check and the tree that carries the state passes. Correct as ordered.
- **`2147e58`, "a turn refuses to start on loop state that origin does not carry".** The order was a sync, not
  a comparison, "or it will deadlock the loop". The code adopts origin's state through the merge that follows
  and refuses only local-only `loop/state` commits or uncommitted state, naming both boards. A lagging
  checkout is not refused, which is the point of the order. Correct as ordered. Its body also records that the
  first wiring test was satisfied by a `merge` further down the file and was fixed, which is the kind of
  detail that makes the commit readable.

Neither commit's rule covers the candidate gap above: both are about `loop/state`, and the candidate is a
different object.

## The gate

Run by me at `88e4dbf`: `node --test "tests/**/*.test.mjs"` gives **171 tests, 171 pass, 0 fail, 0 skipped**.
That is T-011's 163 plus the eight tests the two `orchestrator:` commits added. No game code changed in this
round.

## The six objections, and what proves each

| # | Answer | How I verified it |
|---|---|---|
| O-1 | D-007 classifies the destination first, with a table: own tile and distance-1 attacks limited by speed, another nation's tile beyond one hex limited by range alone with speed irrelevant, water and unowned land refused, and a range-1 type can never bombard | Read D-007 revision 2; artillery's speed 1 and range 3 now reach a bombardment at distance 2, and the plan's test section carries the three assertions I asked for |
| O-2 | D-005 carries points and the level on the unit line, the serialiser writes the level from the points, the parser refuses a contradiction | Read D-005 revision 2 and the A5 test entry: the bytes of a 100-point unit read level 5, two states differing only in points differ in the bytes, a hand-written contradiction is refused |
| O-3 | The shapes use the one-token tile with counts 5 and 6, counting the command word | Counted both lines myself; see the concession below |
| O-4 | 6.67 to one, floor 23 shown with its arithmetic and 25 chosen for the 1.108x margin, supply's 4x and 3.8x, attack plus defence 5 to 24 | Recomputed all four with my own script: 2,400,000 x 22 = 52,800,000 loses, x 23 = 55,200,000 wins, 60,000,000 / 54,144,000 = 1.108, 100/25 = 4, 94/25 = 3.76, sums run 5 to 24 |
| O-5 | Engineers defence 10, D-001 says supply and engineers are priced for their effect on a factor, and the plan has a domination test | Walked the eight rows with my own script: no row is at least as good as another on every attribute with lower better for cost, upkeep and draw |
| O-6 | plan.md names the four assertions and what each becomes, and its "Not doing" paragraph says four change | Read plan.md and the four sites: `tests/unit/simulation.test.mjs:294` and `tests/unit/commands.test.mjs:15`, `16`, `81` |

**My O-3 count was wrong.** I wrote that `move` was 7 tokens. It is 6: `move p1 3,4 5,6 infantry 2` is
`move`, `p1`, `3,4`, `5,6`, `infantry`, `2`. The Architect is right and I said so in the objection file. The
record was still wrong when I raised it (it said 6 and 7 for shapes that were 6 and 8), so the finding stood,
but the number in my proposed fix was off by one and the record now carries the Architect's count, not mine.

## Notes

- **Two sentences in D-001 now contradict its own table, and the fix that caused it was mine.** With
  engineers at defence 10, "anti-air has the highest defence after tanks" (line 42) and "anti-air are the best
  defence for 40" (line 55) are both false: engineers hold 10 for 30 gold and tanks hold 10 for 50. Neither
  line is a criterion and no test reads it, so this is a note and not an objection, but the record should not
  say it. Suggested: "engineers and tanks share the highest defence at 10, anti-air the highest of the three
  types that shoot beyond their own tile", and "engineers hold ground as well as tanks for 20 gold less".
- **D-006 still does not say where a winning attacker's survivors stand after a capture.** It now says where a
  losing attacker's survivors are (on the tile they attacked from), which was my R-0 note, and it says the
  captured tile changes owner and the loser's records on it are removed. It never says the winner's survivors
  move onto the captured tile, and A4 reads the byte form after the win, so the record should say it.
- **The objection files arrived with a `## Resolution` section carrying `Status: RESOLVED`, written by the
  Architect's turn.** Six files, added in `0125374`, below the header and outside `## Architect response`. The
  L-2 guard cannot see it because `parseReviewerFields` reads only the header by design, and the orchestrator
  reads the first `Status:` line, so nothing was falsely approved today. It is still a reviewer field asserted
  by the role under review, and a reader or a later parser taking the last `Status:` line would see six
  objections closed before anyone checked them. I removed the six sections and set the header to `RESOLVED`
  myself, which is the reviewer's act. The guard should refuse any reviewer field outside the header, not only
  a change inside it.
- **The candidate gap in the first section.** `agent/architect` must carry the plan revision and the code
  round before either submit, or the reviewer's turn will refuse to merge a candidate origin does not have.

## What the code round must show

The five criteria with the tests plan.md names, the four assertions rewritten rather than deleted, the
bombardment assertions, the domination test, and the gate run on a tree that contains the candidate. I will
run the gate myself, mutate the modules to prove the new tests bite, and verify the landing on `main` before
anything is called DONE.
