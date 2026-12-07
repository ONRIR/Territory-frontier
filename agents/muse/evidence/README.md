# Evidence

Runnable scripts, their output and the renders cited by the design documents.

## Stale copies, found and set aside on 2026-12-07

The architect's worktree carried untracked copies of `t017a-smoothing-cases.mjs` and of the
`t017a-case-corridor-*` and `t017a-case-pocket-*` renders that blocked every merge. They were compared against the
committed files rather than deleted on a guess, and **they are the pre-correction versions**:

- the script's corridor fixture claims the single row `r = 0, q = -3..3` with `b` above and below and **no land at the
  ends** - the shape the Reviewer ruled out in A-056, because a bar with no connection has no connection to lose. The
  committed script adds a blob of `a` at each end;
- the script's header still says "the pictures are the baseline", where the committed version says the renders are the
  baseline and the refusal rests on geometry, not on the pictures;
- the copies also include a `t017a-case-contact-*` pair for the contact-point case that the correction replaced with the
  one-cell gap.

So the committed files are the current evidence and the copies are stale. They were moved to `/tmp/worktree-leftovers/`
(not deleted, not committed) and nothing in the record cites them.
