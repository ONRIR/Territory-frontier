# T-020b - The mutation recipe names the failure it actually produces

**Requester:** the orchestrator operator (Main), at 18:54 EET on 2026-12-07.
**Depends on:** T-016 (which raised it). **Queued behind T-020, before the real-time arc.**

## Why this task exists

T-016's reviewer objection O-4 is a record defect with no behaviour behind it, and it is registered here rather than
folded into T-016, which is closed. `tests/unit/screen-arrangement.test.mjs`'s docstring lists the mutations that must
fail the file, and one of them does not do what it says: dropping one `</g>` from the drawing does not reach the
unclosed-panel branch at all. The walk absorbs the groups that follow the panel, so the panel's body reads the next
panel's rects and strings, and the exact-count assertion is what fails (455 rects against 434). The unclosed branch is
reachable and correct, but only when nothing closes after the body either: drop the minimap's `</g>` and the
`data-hud` group's `</g>` together and every failure reads "the minimap panel's group never closes".

It matters because `task.md` names this file as the pattern later renderer tasks copy. A mutation recipe that does not
reproduce the failure it names sends the next person hunting a report that is not coming.

## In scope

1. **The docstring says what the two mutations show**, in the reviewer's measured terms: one dropped `</g>` absorbs
   what follows and fails the count assertion; both dropped reach the unclosed branch.
2. **Each recipe is run in the round that changes it**, at that round's tree, and the failure text it produces is
   quoted in the record. The claim is the run, not the wording.

## Out of scope

- Any assertion, any threshold, any test body: this task changes prose in a docstring and nothing else.
- Reopening T-016, whose four boxes stay as the operator resolved them.
- The other files that copy the pattern: they are corrected when they are next touched.

## Rules that apply to this task

- If running a recipe shows a third behaviour again, the docstring says that instead, and the record quotes it.
- The gate stays green and no test count changes.

## Definition of done

The criterion in `acceptance.md` ticked, a green gate on `main`, and a reviewer approval that cites the two mutations
it ran.
