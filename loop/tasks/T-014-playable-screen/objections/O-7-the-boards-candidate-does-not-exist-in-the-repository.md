# O-7 - The board's candidate is a commit that does not exist in the repository

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: The board names candidate `ec459ec9a5d611c352767eb842fee85eb25a08f2` for T-014 and no such object
exists in any ref. Revision 2's artifacts are at `4281081` on `agent/architect`; the candidate the board names
was superseded when the branch was re-committed over main. A reviewer following the board gets nothing, and
the landing guard's ancestor check at the code round would look for a commit that cannot be found.

Evidence: `git cat-file -t ec459ec9a5` fails with "Not a valid object name" in the main checkout and in the
reviewer worktree; `git ls-remote origin agent/architect` is `4281081`; `git show 4281081 --stat` changes
plan.md and D-004 exactly as the revise message describes.

Proposed fix: an `orchestrator:` commit sets the board's candidate to `4281081`, or the architect re-pushes
the object, so the state names a commit a reader can fetch. This review was written against `4281081`.
