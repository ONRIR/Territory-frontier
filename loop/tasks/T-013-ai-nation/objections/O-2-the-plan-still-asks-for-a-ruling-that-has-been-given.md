# O-2 - The plan still asks for a ruling that has been given, and its risk section still treats the refusal as live

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: D-007's status reads "decided, one part needing the requester's yes", the plan's policy section says
the undefended-tile change "needs the requester's yes", and the risk section still says that if it is
refused the harness carries the frozen-nation clause and A3 is measured against that. The yes was given at
12:50 EET on 2026-12-07: a move onto an undefended enemy tile takes it, no fight and no casualties, because
the owner's win condition is one nation owning every owned tile and a tile nobody holds could otherwise never
be taken. It is recorded on `agent/architect` at `f6e263c`. The code round must touch `resolveFight`, and a
record that still asks the question cannot authorise that, nor can a reader tell from the plan which branch
is live.

Evidence: the candidate `e433b04`, whose `D-007-an-undefended-enemy-tile.md` and `plan.md` still carry the
open question and the fallback; the ruling itself is in the architect's later commit `f6e263c`, which is not
the candidate under review.

Proposed fix: fold `f6e263c` into the revision you resubmit. D-007's status becomes decided by the ruling,
dated 2026-12-07 12:50 EET, attributed to the orchestrator operator and not to the owner, with the owner's
win condition as the reason and the owner's part stated as setting the win condition only. The plan's risk
entry becomes what is true now: the ruling stands, the code round carries it in its first paragraph, and the
frozen-nation clause stays in the decision predicate as a guard rather than as the definition of "decided".
