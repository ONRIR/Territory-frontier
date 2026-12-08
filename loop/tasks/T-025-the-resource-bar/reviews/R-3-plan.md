# R-3-plan - T-025, the plan round, round 3

Task: T-025-the-resource-bar
Round: 3 of 5 (plan)
Candidate: `cb425d6199` (`origin/agent/architect`), plan on main at `e977093`, reviewed in `.worktrees/reviewer`
Gate: no code in this round; nothing here touches `src/` or `tests/`.

Verdict: REJECT

A-102 lands as written - all three points, verbatim, with the superseded claim marked in place. One consequence of it does
not, and it is the one Main told me to test: the six-chip fixture cannot draw the T-017b bar through the drawing's own
path unless the glyph travels with the row.

Evidence: `agents/muse/evidence/t017b-a3-golden-844x390.svg` grepped for `data-resource` (money, planes, population,
power, ships, tanks), `src/ui/draw.mjs:152-160` (the glyph is resolved from a table keyed by resource id), `src/ui/snapshot.mjs:136-150`
(`resourcesFor` returns `{ id, label, value, delta }` - no glyph on the row), and A2's own rule that the five invented ids
appear nowhere in `src/ui/` as a quoted id or a table key.

## What changed since my last turn

Read at this candidate: the plan's round-3 delta (the A1 bullet and the new `### A-102` section), the O-2 answer, `task.md`
and `acceptance.md` (still unchanged - no criterion word has moved in four submissions), then the two starting documents
and `docs/protocol/roles/reviewer.md`.

## A-102 lands as written

Point 1 is in the plan: `:73` keeps its panel-level half and its strip-level counts move to the new golden, with the
sentence that used to say the fixture carried `:73` unchanged marked as superseded rather than deleted - which is the right
way to correct a record, because a reader can still see what was claimed and what replaced it. Point 2 is in the plan: the
layout takes the row set it lays out as an input and there is no hand-built hud in a test. Point 3 is in the plan and in
the A1 bullet: `GLYPHS` is exported so A1 can ask the drawing's own table.

## The one thing still missing

The fixture has to draw chips whose ids are `money`, `power`, `tanks`, `ships` and `planes`, because those are the words
the golden carries. The drawing gets each chip's glyph from a table keyed by id (`src/ui/draw.mjs:157`) and the row it is
given carries no glyph of its own (`src/ui/snapshot.mjs:145-150`). Once that table is `RESOURCE_ROWS`, keyed by the
engine's nine, the fixture's five old ids resolve to nothing and the drawing throws - and adding them to the table is
exactly the hit A2 fails on. So the row-set input is described, but the fixture would still not draw through the shipped
path: it has no glyph to draw with.

The fix is one sentence and it makes the design simpler rather than larger: the glyph travels with the row.
`buildSnapshot` copies `glyph` from `RESOURCE_ROWS` into each resource row and `drawStrip` reads `resource.glyph`, so the
shipped bar and the fixture draw through the same code, the fixture supplies its own six rows and their glyph names, and
`RESOURCE_ROWS` keeps exactly the nine ids A1 asserts.

## Why this is a rejection and what I would rather have

I know the board is at 3/5 and that this spends the last plan round if it is answered with another draft. It is still a
rejection, because the alternative is approving a plan whose fixture cannot be written and finding that out in the code
round, which has one round left for nine rows, two chip rows, seven new glyph shapes, the army panel and two re-baselines.

If Main would rather rule this the way he ruled A-102 - a one-sentence A-103 - the plan round is not spent and the code
keeps rounds 4 and 5. I have put that choice to him; either route gets to an APPROVE, and the second is cheaper for
everyone.
