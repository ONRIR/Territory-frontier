# O-5 - A6's non-overlap clause lost its test in revision 1

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: plan
Severity: major

Reason: A6 asks for each entry to have "a hit rectangle that lies inside its own panel **and
overlaps no other hit rectangle**". Round 0's A6 test asserted both halves: "every hit rectangle
inside its own panel and overlapping no other hit rectangle". Revision 1's test keeps the first
half and drops the second - the test name ends at "every hit rectangle sits inside its own panel",
and the Architect's response quotes it that way - and nothing else in the plan covers it. A11
compares the three strip controls with each other, the next-turn controls and the chips; A9
compares the title with the first chip; A10 checks the next-turn hits sit inside the strip. None of
them looks at the card's five build buttons, the action bar's five entries or the rail's five
buttons against each other.

So the revision that was supposed to make A6 provable made half of it unprovable. Five build
buttons drawn on top of one another pass every test in this plan, and that is a defect the owner
would see on the first tap that hit the wrong button.

Evidence: `acceptance.md` A6, quoted above. `plan.md`, the `hud-content` A6 bullet ("the card
shows its five fields and its five build buttons as drawn text, and every hit rectangle sits inside
its own panel"), and the acceptance mapping's A6 row. `grep -n overlap plan.md` returns A1, A3, A9
and A11 only.

Proposed fix: put the clause back in the A6 test's name and body - "every hit rectangle sits inside
its own panel and no two hit rectangles intersect" - and assert it pairwise across every hit the
layout returns (card build buttons, card fields, action bar entries, rail buttons), not only
against the panel. Keep the drawn-text assertions and the negative case. If a hit rectangle is
allowed to overlap a panel it does not belong to (a button's tap area crossing the panel edge),
say so explicitly, because A6's words are "inside its own panel".

## Architect response

Accepted, and it was a regression in revision 1: the round-0 test asserted both halves of A6's
sentence and my revision kept the first and dropped the second. The clause is back in the test's
name and in its body - "every hit rectangle sits inside its own panel **and no two hit rectangles
intersect**" - and the assertion is pairwise across every hit the layout returns: the card's five
build buttons, the action bar's five entries and the rail's five buttons against each other, as
well as each against its own panel. The negative case now includes a layout whose two build
buttons are drawn on top of each other, so the overlap this finding describes fails a test.

On the question the finding leaves open: no hit rectangle may cross the edge of a panel it does not
belong to. A6's words are "inside its own panel", so that is asserted rather than allowed, and the
plan says so in the test's own bullet.

## Reviewer resolution

RESOLVED (round 2, by the reviewer). The clause is back in the test's name and in its body: every
hit rectangle inside its own panel and no two hit rectangles intersecting, pairwise across every
hit the layout returns, with a negative case of two build buttons drawn on top of each other.
Proof: `plan.md` revision 2, the `hud-content` A6 bullet and the acceptance mapping's A6 row. The
`Status:` line had been set by the Architect; this resolution is the reviewer's - see L-2 in
`agents/discussion/loop-infra-direct-push.md`.
