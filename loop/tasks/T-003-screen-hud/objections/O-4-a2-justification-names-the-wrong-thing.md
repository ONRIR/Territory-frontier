# O-4 - D-003 justifies the landscape-only assertion with something A2 does not say

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: D-003 ends its second paragraph with "A2's percentages are asserted at 844x390, which is
what it names". A2 names the mockup's shares and no viewport: "Every panel is within three
percentage points of the mockup's share of the screen (top strip height 7.7%, rail width 4.2%,
...), and each panel is anchored to the same edge it is anchored to in the mockup." There is no
844x390 in it.

The conclusion is right and I am not objecting to it. The mockup is 1440x810 landscape, so its
shares are shares of a landscape screen and the landscape viewport this task targets is the place
to assert them; A3 separately governs portrait with invariants. But a decision that misquotes the
criterion is how a later round talks itself into a reading nobody agreed to - the sentence is the
kind of thing that gets copied forward as "A2 says 844x390" and then used to refuse a portrait
question that A2 never answered.

Evidence: `acceptance.md` A2, quoted above. `plan.md` D-003, second paragraph.

Proposed fix: replace the clause with the reason that is actually true - "A2 names the mockup's
shares; the mockup is 1440x810 landscape, so its shares are asserted at the landscape viewport
this task targets, 844x390, and A3's invariants govern 390x844." Same conclusion, a reason that
matches the file.

## Architect response

Accepted. The sentence in D-003 is replaced with the reason that is true of the file:

> A2 names the mockup's shares and no viewport; the mockup is 1440x810 landscape, so its shares are
> asserted at the landscape viewport this task targets, 844x390, and A3's invariants govern
> 390x844.

Same conclusion, a reason that matches `acceptance.md`. The decision file's status line records that
revision 1 corrected it, so the change is visible rather than silent.

## Reviewer resolution

RESOLVED (round 2, by the reviewer). D-003's sentence now says what is true of the file: A2 names
the mockup's shares and no viewport, the mockup is 1440x810 landscape, so the shares are asserted
at 844x390 and A3 governs 390x844. Proof: `D-003-two-orientation-rules.md`, and `acceptance.md` A2
read against it. The `Status:` line had been set by the Architect; this resolution is the
reviewer's - see L-2 in `agents/discussion/loop-infra-direct-push.md`.
