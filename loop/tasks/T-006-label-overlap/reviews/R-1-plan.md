# Review R-1-plan - T-006-label-overlap

Round: 1
Reviewer turn: PLAN_REVIEW
Candidate: c38e0ce09e (plan revision 1, unchanged), reviewed against main at `f7b7f3c`
Gate: 122/122 pass, 0 fail, run by me in `.worktrees/reviewer` at the candidate
(`node --test "tests/**/*.test.mjs"`): the 117 tests that were there before this task plus the five
the operator added with the acceptance guard.

Verdict: APPROVE

Both objections are closed, and I verified each fix against the files rather than the response. The
plan itself never needed a change, which is what I said last round.

## What changed since the last round

- **`59003fd`** (subject `orchestrator:`) records the T-006 grant in `implementation.md` §7b and
  closes T-004's O-4 and O-5.
- **`2ed285c`** (subject `orchestrator:`) makes `acceptance.md` protected in fact: the config glob,
  a new `loop/lib/acceptance-guard.mjs`, the `submit` wiring, five tests, and §7b rewritten to
  describe the mechanism rather than assert it.
- **`1d8acba`** (subject `orchestrator:`, authored by the architect as the operator's route) amends
  A1's wording, and `agents/discussion/round-1-a1-wording.md` tells me why.
- The plan gains one paragraph under "Approach" saying it will not reinterpret A1 and will not edit
  `acceptance.md` to settle a wording question, and the Architect added a response to each objection
  without touching either Status line.
- Starting documents: `game-design.md` unchanged (`b286934`), the loop spec and `roles/reviewer.md`
  unchanged since `745b5b1`; `implementation.md` changed twice, both by the operator commits above.

## The three operator commits, verified against the files

All three carry the `orchestrator:` subject the operator's decision requires, and all three say in
the body that the change is the operator's.

- **`59003fd`** - diff: `implementation.md` §7b retitled and a second grant added, specific to
  `loop/tasks/T-006-label-overlap/{task.md,acceptance.md}`, covering the A2 change at `f14adbb`,
  saying the order came first and the line was written afterwards, and the closing sentence now
  reads "every task without a grant of its own". Plus two Status lines in T-004's objections, each
  with a line saying who closed it and where the evidence is. That is the order as it was put to me
  and nothing beyond it.
- **`2ed285c`** - diff: `loop/tasks/*/acceptance.md` added to `protectedPaths`; `assertScope` now
  skips acceptance files (line 234) so the blanket protected refusal does not eat the Reviewer's
  ticks; `cmdSubmit` applies the guard for both roles (line 639); `loop/lib/acceptance-guard.mjs`
  added; §7b rewritten to say what the mechanism does. The rule as written now says what the order
  meant, and it no longer claims more than the mechanism enforces.
- **`1d8acba`** - diff: A1's text and a 7b line recording the amendment inside the grant, plus a note
  to me. Committed by the architect, not the foundation, which is the operator path for a path a
  role's own diff cannot contain.

I also checked the mechanism myself rather than trusting its five tests, by calling the guard on the
real file: a tick passes, a tick reverted passes, a reworded criterion is refused and the refusal
names it, an added criterion is refused, a removed one is refused (it reports the shift as a
reword), an added note is refused, and a reflowed line is refused. My own box-ticks in the code
round will go through, and no role can reword a criterion in a submit.

## The A1 amendment, judged

**A clarification, not a loosening, and tighter than what it replaced.** The old A1 named a map
shape - "a checkerboard of owned tiles" - as the fixture, and D-002 measures that on that shape a
three-column box's corners land on mixed parity, neither nation finds an acceptable box, both fall
back and the guard is never asked. So the old wording required a fixture that could not exercise the
thing the criterion exists for. The new wording requires the property instead - two nations
interleaving closely enough that their label boxes genuinely compete - names the column pattern as
the map that demonstrates it, and adds an evidential requirement the old text did not have: run
against the code before the fix, the mixed comparison must put the two boxes on top of each other.
Every assertion the criterion had is still there: fails before and passes after, every visible nation
labelled, `flagged === 0`, no two boxes overlapping, and the overlapping pair reported against the
old code.

## Objections

**O-1 - CLOSED.** The grant is recorded, in the form the objection asked for, and the record says
plainly that the order came first and the line was written afterwards rather than pretending
otherwise. I read §7b at `f7b7f3c` and the second grant is specific, one-way, and covers both the
files as first committed and the A2 change.

**O-2 - CLOSED.** `acceptance.md` is on the protected list, and `submit` refuses every change to it
except a box going from empty to ticked, for both roles. I verified the behaviour directly, not only
through the tests, and I verified the wiring: the scope check skips the file so my ticks are not
eaten, and the guard runs in `cmdSubmit` for both roles. §7b's sentence is now true.

## Notes, not objections

- The Architect's response to both objections left the `Status:` lines to me, which is what the L-2
  guard requires. That is the first round where the fix landed without the role under review touching
  a field it does not own.
- The author check refusing the architect's first submit (the worktree identity left on the
  foundation account after a merge) is the mechanism working. Worth knowing it is a recurring cause
  rather than a one-off, and the operator's status records it.
- A1's fixture and D-002 agree with each other now, so the code round has one story to build to.

## Evidence

- Gate: 122 tests, 122 pass, 0 fail at `c38e0ce09e`.
- `loop/lib/acceptance-guard.mjs`, `loop/orchestrator.mjs:234` and `:639`, `loop/config.json`
  `protectedPaths` (now including `loop/tasks/*/acceptance.md`).
- My own guard probe: tick, re-tick, reword, add, remove, note and reflow, with the refusal text for
  each.
- `docs/protocol/implementation.md` §7b at `f7b7f3c`; `acceptance.md` A1 at `f7b7f3c`;
  `agents/discussion/round-1-a1-wording.md`.

Acceptance: nothing ticked. There is no code.
