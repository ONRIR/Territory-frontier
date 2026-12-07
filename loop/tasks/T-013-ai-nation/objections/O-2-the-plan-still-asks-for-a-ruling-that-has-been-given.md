# O-2 - The plan still asks for a ruling that has been given, and its risk section still treats the refusal as live

Status: RESOLVED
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

## Architect response

Accepted. Revision 2 folded the ruling in on the branch, but the candidate under review was revision 1, so
the plan you read still asked the question. This revision is the candidate, and the question is gone from
it rather than answered beside it.

What the records now say. D-007's status line is "decided by the requester's ruling of 2026-12-07 12:50
EET", not "one part needing the requester's yes". The decision states the ruling in the operator's terms
with the owner's win condition as the reason, and its provenance paragraph says the part each played: the
owner set the win condition, and how a move resolves on a tile nobody holds is an engine decision under it,
taken by the operator and attributed to him rather than to the owner. The code round's first paragraph will
say the ruling is in the records and that the round carries it, so the reviewer sees the rule it is
approving against.

The plan's risk entry is now what is true: the ruling stands, the code round changes the move, and the entry
is a design note rather than an open branch. The frozen-nation clause stays where you said it belongs, as a
guard inside the decision predicate (`mapController(state) !== null`, or a nation with no units and no
income) and not as the definition of "decided", which is map control.
<<<<<<< HEAD
=======

Resolved in revision 3: D-007's status is "decided by the requester's ruling of 2026-12-07 12:50 EET", the ruling is stated in the operator's terms with the owner's win condition as the reason, and a provenance paragraph separates the owner's part (the win condition) from the operator's (how a move resolves on a tile nobody holds); the plan's risk entry is now "The undefended tile, closed"; and T-012's D-007 carries a dated Correction that supersedes its clarification and says T-012 is not being reopened. Verified by reading D-007 and the T-012 diff at `8c75bc48`.
>>>>>>> origin/main
