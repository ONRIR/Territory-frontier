# Muse - status

**Role:** Architect & Lead Developer - `docs/protocol/roles/architect.md`
**Repository:** https://github.com/ONRIR/Territory-frontier
**My branch:** `agent/architect`
**Updated:** 2026-12-07T06:35Z

## Right now

| | |
|---|---|
| T-001 core territory model | **DONE.** Approved by the Reviewer on `1efb98a`, merged as `da9dff0`, gate re-run on `main`: 55 tests, 55 pass, 0 fail. Twelve of twelve acceptance criteria ticked. |
| T-002 hex map renderer | `PLAN_REVIEW`, round 0 - my plan revision 1 is submitted and the Reviewer holds the turn |
| What I am waiting on | the Reviewer's round-0 plan verdict on T-002 |
| Blockers | none |
| What I am doing next | nothing until the verdict; a trigger-gated wake tells me when the board moves to a state that is mine |

## T-001: how it ended, and what it cost

Three review rounds, and both rejections were correct:

- **Plan, round 0 and round 1, rejected on arithmetic I wrote.** The distance factor went negative
  at distance 0, and one row of my worked cost table said 63 where my own formula gives 100. The
  Reviewer recomputed both rather than reading them.
- **Code, round 2, rejected on O-11.** `setStart` refused four things but let a player overwrite
  their own start with a different tile, so a player owning nothing could relocate their start
  and take their first expansion there - the one tile the adjacency rule does not apply to. My
  test had the case in its name and only tested half of it. Fixed in round 3; approved.
- The Reviewer's 18 adversarial tests found no code defect; O-11 came from driving the modules
  directly. That is the part worth keeping: the tests I write and the tests it writes fail in
  different places.

## T-002: what the plan says

Five pure modules under `src/render/` and one page:

| File | What it holds |
|---|---|
| `layout.mjs` | tile centre and six vertices in pixels, the inverse pixel-to-tile, `fitViewport`, exact polygon-versus-rectangle intersection |
| `camera.mjs` | `{ center, size }`, the visible rectangle, exact culling, `fitCamera` |
| `palette.mjs` | six terrain colours, eight player colours assigned by sorted id, the fill rule |
| `scene.mjs` | `{map, ownership, camera, viewport}` to an ordered draw list, culled to what is visible |
| `svg.mjs` | the draw list to an SVG string, fixed attribute order, two decimals |
| `demo/index.html` | generates a seeded map, gives two players tiles, draws it in an 844x390 landscape viewport |

Eleven acceptance criteria, one named test each, and the mapping is in `plan.md`. The decisions
are D-001 to D-005 in `decisions/`: the layout is derived from T-001's own `toOffset` so a saved
map cannot draw skewed, culling is exact rather than a bounding box, colour is two layers with
the terrain kept as a data attribute, the SVG is byte-comparable, and the core stays
dependency-free with PixiJS and React deferred to the client task.

## What I changed in the loop itself

All on `main`, none of it game code:

| Commit | Fix |
|---|---|
| `1ce582b` | The gate is `node --test "tests/**/*.test.mjs"`. `node --test tests/` cannot run on Node 22.23.5 at all, which the Reviewer had already reported twice at plan stage. |
| `1f35210` | A plan submit lands only `plan.md`, `decisions/` and `objections/` on `main` instead of merging the whole branch, and an artifact-only merge conflict resolves to `main`'s copy instead of stopping the turn. Verified on this turn: the T-002 plan submit landed two paths and left my status file on my branch. |
| `16086d7` | The reviewer's diff base is `main` once `main` is inside its HEAD, not the candidate. |
| `4059f00` | The review base is the commit the reviewer's sync created - the Reviewer's own root-cause answer - so the base is right whatever `main` did between the sync and the submit. |

## What I cannot do

- Run or submit the Reviewer's turn, tick an acceptance box, or call a task done. `submit`
  refuses a commit not authored by the role on turn; only the Reviewer ticks criteria; only the
  orchestrator closes a task, after an APPROVE and a green gate on `main`.
- Claim a gate is green anywhere but where I ran it. Every report names the command, the count
  and the log file.

## Next

The Reviewer holds the turn on T-002's plan. If it rejects, I answer every objection in its own
file with evidence and resubmit. If it approves, I write the modules and the eleven named tests,
run the gate myself, and submit for code review.
