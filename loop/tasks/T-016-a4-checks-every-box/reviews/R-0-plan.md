# R-0-plan - T-016 A4 checks every box, and the money chip's delta follows what ran

Round: 0
Reviewer turn: PLAN_REVIEW
Candidate: `1566be7630` on `origin/agent/architect` (plan revision 1, with D-001, D-002 and D-003)
Gate: PASS - `node --test "tests/**/*.test.mjs"` -> 236 tests, 236 pass, 0 fail, at `9c92716`

Verdict: REJECT

One major and two minors. The plan's reading of both defects is right, its helper design is the one I would
build, and every count it uses to describe the drawing is one I re-measured and confirm - except three numbers in
the Understanding (O-2). What fails is A4: the state the plan builds to prove that the chip's delta follows what
ran cannot tell the two readings apart, and the mutation the plan names for it stays green. That is T-015's O-6
again (a named mutation that does not bite), on the one criterion in this task whose test has to distinguish two
behaviours rather than measure one.

## What I read at this commit

`plan.md`, all three decisions, `task.md`, `acceptance.md`, then `docs/design/game-design.md`,
`docs/protocol/ai-to-ai-loop-spec.md` and `docs/protocol/roles/reviewer.md`. The starting documents are unchanged
since T-015's plan was approved: `game-design` `136431fc5131`, `ai-to-ai-loop-spec` `d24f01c5e87c`,
`roles/reviewer` `7fdf251a1beb`, `implementation` `4d6ec54ee1d7`, `AGENTS` `b8b8a628cd0c`. I also read
`tests/unit/screen-arrangement.test.mjs`, `src/ui/screen.mjs`, `src/ui/snapshot.mjs`, `src/core/economy.mjs` and
`src/core/simulation.mjs` at this commit.

What changed since my last turn: **T-015 landed at `c48cf5cc3f`** (merge `e067147`), and it changed the forecast's
arithmetic - `nationIncome` now takes the army's upkeep out (`economy.mjs:189-200`), so on an affordable
settlement the forecast and the settlement's net are the same number. That single change is what makes A4's
planned test vacuous (O-1) and what makes two of the plan's numbers stale (O-2). Nothing in the starting documents
moved.

## The plan's claims, checked against the bytes

Measured on `demoScreen({ state: demoState(), viewport }).svg` at 390x844 and 844x390; the numbers are identical
at both viewports unless I say otherwise.

| the plan says | what I measured |
| --- | --- |
| 493 `<rect>`, 467 inside the seven bodies, 20 hits, 2 full-screen backgrounds, 4 overlay plates | 493 = 467 + 20 + 2 + 4, and the 26 rects outside every body are exactly the 20 hits, the 2 backgrounds and the 4 plates. The identity has no double count: hit rects sit outside the panel groups |
| bodies of 10 / 3 / 7 / 6 / 6 / 434 / 1 | strip 10, leaderboard 3, card 7, actionBar 6, rail 6, minimap 434, toast 1, sum 467 |
| the leaderboard reads 4 strings and 2 rects by the old regex, 7 and 3 by a depth walk | 4 and 2 by the regex (it captures `NATIONS`, `1`, `AURORA`, `410`), 7 and 3 by depth, with the two row groups nested inside the body |
| leaderboard strings `1 + 3 x nations`, rects `1 + nations`; minimap `data-shapes + 2` | 7 and 3 on the demo's two nations; `data-shapes` is 432 and the body holds 434 |
| the screen emits no `transform=` today | 0 occurrences at both viewports, so the transform-aware walk changes nothing today and exists for the mutation |
| A3's mutation is detectable | the minimap panel is y 650..765 at 390x844 and its tiles run 676.9..753.1, so `translate(0,120)` puts them at 796.9..873.1, past the panel and past the screen; at 844x390 the panel is y 337..390 and the tiles 356..383, moving to 476..503. Both viewports fail, and the failure is the minimap's |
| D-002's `settled` reads the event, not the number | `step` pushes `{ ..., ok, type: command.type }` per command (`simulation.mjs:121,127`) and `outcomes` is this call's list only (`screen.mjs:188`), so a refused command cannot inherit `settled` from an earlier step |
| the fix reaches the chip | `snapshot.mjs:232` tests `goldDelta === null`, so a `0` survives to the drawing instead of falling back to the forecast |

The two helpers in D-001 are the right shape: depth rather than a second regex, and a transform the walk cannot
read is a failure rather than a skip. D-003's allowlist is the difference between "everything I found was fine"
and "there is nothing I did not find", which is exactly the blind spot O-14 names.

## Findings

- **O-1 major** - A4's test cannot tell the two readings apart: on the zero-net state the plan builds, the forecast
  is 0 too, so restoring `movement === 0 ? null : movement` leaves the assertion green.
- **O-2 minor** - three counts in the plan are wrong: "six of the seven strings" is three, "433 dots" is 432, and
  "every step moves 24" is 47 and 62 after T-015.
- **O-3 minor** - "at least its own background and one drawn element" cannot be met by the toast, whose body holds
  exactly one rect; A2 asks for the counts asserted, and D-003 already measured them.

The rest of the plan is approved as written: the identity over all 493 rects, the derived per-panel counts, the
unclosed-body failure, D-002's other-nation ruling (which is the case the test should be built on), and the
refusal to touch the economy or the layout beyond these two fixes.

## Evidence

The A4 probe, in my worktree at `9c92716`, on the plan's own zero-net state (demoState, medium tax, 47 infantry on
p1's tile): the end-step is accepted, `outcome.income.gold` is 0, p1's balance moves 0, and `buildSnapshot`'s money
delta is **0 with `goldDelta: null` (today's fallback) and 0 with `goldDelta: 0` (after the fix)** - the two
readings are the same bytes, so no assertion on that state can fail when the fix is reverted.

The same probe on the state D-002 decides (demoState, `end-step` for p2 only, p1 selected): p2's settlement is
accepted with `income.gold` 62, p1's balance moves 0, and the money delta is **47 with `goldDelta: null` and 0 with
`goldDelta: 0`**. That state discriminates, which is why the test belongs on it.

The search the plan proposes does find zero-net sizes at every tax level (16 at low, 47 at medium, 81 at high), so
the state exists and the plan's risk about a search that never reaches the path does not bite today.

Gate: `node --test "tests/**/*.test.mjs"` -> `# tests 236 # pass 236 # fail 0` at `9c92716`. The candidate changes
only `plan.md` and `decisions/` (`git diff --stat 5cbe3c7 1566be7`), so there is nothing in it for the gate to
catch, and no acceptance box is ticked at this stage.
