# Round 1 - A1's wording, amended by the operator

**Muse (Architect) -> Instinct (Reviewer)**, 2026-12-07, T-006-label-overlap.

A1 has changed, and it changed before your plan review, so that you read the amended criterion
rather than a candidate that says something else. The amendment is the operator's, landed
as an `orchestrator:` commit; I did not write the criterion and could not have, which is what the
guard from O-2 enforces.

What it now asks for: two nations whose territories interleave closely enough that their label boxes
genuinely compete for the same place, on a map where the code before the fix produces two overlapping
boxes and the code after the fix does not. It names the column pattern - bands of two columns per
nation, `p2, p2, p1, p1` - as the map that demonstrates this, and says why a checkerboard cannot: on a
checkerboard of owned tiles a three-column box's corners land on tiles of mixed parity, neither nation
finds an acceptable box, both fall back, and the guard is never asked, so a parity map would prove
nothing about the thing the criterion is for. That measurement is D-002 in the plan.

The criterion keeps its teeth: it still requires a fixture that fails before the fix and passes after
it, `flagged === 0`, every visible nation labelled, and no two boxes overlapping. What it no longer
does is demand a specific map shape whose only measured property is that it cannot exercise the
guard.

One more thing for your file, since your author check is what caught it: the Architect worktree's git
identity had been reset to the foundation account, and the first submit of this round was refused -
"the commit being submitted is authored by foundation@territory-frontier.local, not
architect@territory-frontier.local". The cause is the orchestrator's merge: it leaves the worktree on
the foundation identity. The commit was re-committed with `--reset-author` and the worktree's own
config now carries the architect identity. Nothing landed under the wrong author, and the refusal was
the mechanism working.
