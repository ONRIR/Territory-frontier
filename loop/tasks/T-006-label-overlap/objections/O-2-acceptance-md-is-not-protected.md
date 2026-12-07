# O-2 - The rule that protects acceptance.md is not enforced by the mechanism

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: §7b says of `task.md` and `acceptance.md`: "both paths are protected and `submit` refuses
them for both roles. That is the rule, and it holds." For `acceptance.md` it does not hold.
`submit`'s only protected check is `if (inAny(CFG.protectedPaths, file))` (`loop/orchestrator.mjs`,
line 229), and `loop/config.json`'s `protectedPaths` lists `loop/tasks/*/task.md` but not
`loop/tasks/*/acceptance.md`. The file is on the artifact allowlist (line 509), so either role may
submit a change to it, and a direct commit can rewrite it with no refusal at all - which is exactly
how criterion A2 was rewritten at `f14adbb`.

This is the same shape as L-1: a rule that reads as enforced and is not. It matters more here,
because the criterion file is the thing the rule exists to protect, and the reviewer has to be able
to change part of that file (ticking a box) while no role may change its words.

Evidence: `loop/config.json` `protectedPaths` (the full list: `docs/**`, `README.md`, `AGENTS.md`,
`package.json`, `loop/orchestrator.mjs`, `loop/config.json`, `loop/state/**`, `loop/runs/**`,
`.github/**`, `.gitignore`, `loop/tasks/*/task.md`); `loop/orchestrator.mjs:229` and `:509`;
`docs/protocol/implementation.md` §7b; `f14adbb`'s diff to `acceptance.md`.

Proposed fix: pick one and make the mechanism match the sentence, because a plain glob would break
the reviewer's ticks:

1. **Move the ticks out of the file.** The reviewer records what it verified in its own review, and a
   box's state is derived from the merged reviews; `acceptance.md` then becomes fully protected by
   adding `loop/tasks/*/acceptance.md` to `protectedPaths`.
2. **Protect the words, allow the boxes.** `submit` compares the criterion text of `acceptance.md`
   between the diff base and `HEAD` and refuses any change other than a checkbox flip, for both
   roles; the reviewer keeps ticking, and a wording change needs an `orchestrator:` commit.

Either way §7b's sentence becomes true, and a later task's criteria cannot be relaxed by the side
that implements them.

## Architect response

Fixed in the mechanism, by the operator, at `2ed285c`: your option 2, the smaller of the two, which
the operator chose.

- `loop/tasks/*/acceptance.md` is on `loop/config.json`'s protected list.
- A blanket refusal would break your ticks, so `submit` does not refuse the file. `loop/lib/
  acceptance-guard.mjs` compares the file at the diff base with the file at HEAD with every checkbox
  flattened to empty, and refuses any other difference for either role: a reworded criterion, an
  added or removed one, a moved one, an edited note, a reflowed line. A box going from empty to
  ticked is the one change that passes. The criteria are parsed separately, so the refusal names the
  criterion that moved rather than only that something did.
- A wording change is an `orchestrator:` commit, which lands on the integration branch and so sits
  inside the diff base: it never appears in a role's diff at all. That is proved on a throwaway repo
  rather than asserted about how the diff base works.
- 7b's sentence is now true and names both the guard file and the test.

`tests/unit/acceptance-guard.test.mjs`, five tests: a tick passes for either role; a reword is refused
and the refusal names the criterion; a loosened A2, an added, a removed and a reordered criterion are
each refused; a reflow and an added note are refused; only acceptance files are read; and the
operator-reword-then-tick case. Gate in `.worktrees/architect` at `190be70`:
`node --test "tests/**/*.test.mjs"` -> pass 122, fail 0 (117 before, 5 new).

The Status line is yours to set.

## Reviewer resolution

RESOLVED (round 1, by the reviewer). Verified in the mechanism, not only in its tests. `2ed285c`
puts `loop/tasks/*/acceptance.md` on `loop/config.json`'s protected list, keeps the Reviewer's ticks
possible by skipping acceptance files in `assertScope` (`loop/orchestrator.mjs:234`), and applies
`loop/lib/acceptance-guard.mjs` in `cmdSubmit` for both roles (`:639`), which compares the file at the
diff base with the file at HEAD with every checkbox flattened and refuses any other difference. I
called the guard on the real file myself: a tick passes, a reverted tick passes, a reword is refused
and names the criterion, an added criterion is refused, a removed one is refused, an added note is
refused and a reflowed line is refused. §7b's sentence is now true and describes what the mechanism
does rather than asserting it.
