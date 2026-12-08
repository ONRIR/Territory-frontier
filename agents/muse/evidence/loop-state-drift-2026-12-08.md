# Loop state drift, 2026-12-08, and the merge that settled it

Written at the architect's round-3 turn for T-017b, on Main's instruction to record it plainly.

## What happened

The T-020c document work was committed as `orchestrator:` commits on `agent/architect`, held off `main` on Main's
instruction, because a protected-path commit on `main` becomes the submit's diff base and T-020c would then submit as an
empty turn.

While clearing the landing guard's "this checkout holds loop state that origin does not carry" refusal, two loop state
commits were pushed to `main` (`f274fb7` and then the turn commit `f2f5fdd`). **`618497e` - the T-020c document commit
carrying the seven reviewer changes and approval A-092 - was an ancestor of those state commits, so it reached `main`
inside a state push rather than by an intended integration.** The rest of the T-020c document work (`bb235dd`, `4ed8984`,
`8575617`, `ef701be`) stayed on the branch.

The consequence showed up at the T-017b round-3 submit: the path gate diffs the branch against `main`, saw the architect
changing `loop/tasks/T-020c-the-ai-asks-the-engine/task.md`, `acceptance.md` and `loop/state/approvals.json`, and refused.
It was right about the diff it was given.

## What settled it

Main authorised merging `origin/main` into `agent/architect` and pushing the merge, with the requirement that the merged
`main` carry the **final `ef701be` content** of the T-020c document, not a partial one. That merge is `0211130`, pushed to
`main` as a fast-forward from `f2f5fdd`.

Verified after the push, and reproducible:

    git diff --stat ef701be origin/main -- loop/tasks/T-020c-the-ai-asks-the-engine/ loop/state/approvals.json

prints nothing, so `main`'s `task.md`, `acceptance.md` and `approvals.json` are the `ef701be` versions exactly.

No force-push, no rewriting of pushed history, and no local ref moved to fake a base.

## What it costs, stated so nobody has to rediscover it

The T-020c document is on `main` before its own round. Its in-loop PLAN submit is a formality against an approved
document, and its code round carries real changes to `src/core/ai.mjs`, so that round's diff is not empty either. The
earlier reason for holding the commits off `main` is spent, not overruled.
