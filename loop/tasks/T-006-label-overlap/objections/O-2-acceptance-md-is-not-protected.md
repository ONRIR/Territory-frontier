# O-2 - The rule that protects acceptance.md is not enforced by the mechanism

Status: OPEN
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
