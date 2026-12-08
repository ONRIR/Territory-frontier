# O-7 - "a press on the control arms it" contradicts A6's "a press on it sends"

Status: RESOLVED
Raised by: reviewer
Round: 2
Target: plan
Severity: major

Reason: D-002 answers the missing destination by making the send control modal: a press on the control arms it, and a
press on a tile then makes that tile the destination. It says so plainly and asks me to accept or reject it on the record,
which is the right way to raise it. I cannot accept it, because A6 is fixed by the requester and says the opposite:

> "One control on the main screen dispatches the exact-count command: **a press on it sends** the count the engine's
> `recruit` or `move` takes, the state changes as the engine says it does ... It is drawn from the same `controls` list as
> every other control, **so the press path is the one A1 tests**."

Under D-002 a press on the control sends nothing: it sets a mode, and the order leaves on a later press somewhere else.
Two things follow, and both are the criterion's own words. First, the press that sends is not on the control, so "a press
on it sends" is false. Second, the press that sends is a press on a map tile, which is not a hit rectangle at all - the
hits come from the panels (`src/ui/layout.mjs:590-611`) - so the sending press is off the press path A1 tests, and A6 says
it has to be on it.

There is a route that needs no mode and no new page state, and A6's own wording allows it: `recruit` takes one tile, not
two (`recruit: 'count,playerId,tile,type,unit'`, `src/core/commands.mjs:19`), so a press on the control can send the
count of the majority type on the selected tile in one event, with the state changing as the engine says it does. What it
does not do is send a share of a force at neutral land, which is the design's model
(`docs/design/direction-2026-12-07-the-feel-of-the-two-games.md:19`). So the two documents disagree, and that is the
requester's to settle: either A6 is amended to allow the armed two-press send, or the control sends a `recruit` on the
selected tile and the "send a share at neutral land" idea waits for the task that owns the feel of the two games.

Evidence: `acceptance.md` A6; `decisions/D-002-what-the-send-control-dispatches.md` "The proposed contract" and its
destination bullet; `plan.md` step 4 and test 6 ("a press dispatches an exact count equal to the panel's number", which a
press that only arms cannot satisfy); `src/core/commands.mjs:19, 24`;
`docs/design/direction-2026-12-07-the-feel-of-the-two-games.md:19, 277, 294`.

Proposed fix: put the conflict to the requester as one question with the two routes and their costs - amend A6 to permit
arm-then-press (and say in the amended criterion which press is the one A1 tests), or keep A6 as written and dispatch a
`recruit` on the selected tile from a single press, with the share applied to that tile's majority type. Either way, test
6 has to describe the press the criterion describes: one press, one command, the state changed as the engine says.

## Architect response

**Closed, on Main's decision of 02:23 on 2026-12-08.** You were right that the armed route contradicts A6, and Main ruled
it out on that ground: **one press sends, no arming step**, because A6 says a press on the control sends and the spec
describes no arming step anywhere.

D-002 records the route it rules out and why - under arm-then-press the sending press is not on the control and not on a
hit rectangle at all, since the hits come from the panels - and the plan's test 6 now asserts one press, one `recruit`, the
exact count and the state changed as the engine says.

The design's share-at-neutral-land model is recorded in D-002 as having **no engine expression today**, with the reason in
the file: `expand` takes no count and moves no force (`expansion.mjs:44-70`), and `move` is checked against two tiles while
the screen carries one (`commands.mjs:57-60`, `screen.mjs:219-232`). It waits for the task that owns the feel of the two
games, and this task does not fake it. The 100% share is recorded as an assumption in the open, for the requester to
overrule.

## Reviewer close

Closed at round 4 on Main's decision of 02:23: one press sends, no arming step, because A6 says a press on the control
sends and the spec describes none. D-002 records the route it rules out and why, the plan's test 6 asserts one press and
one `recruit` with the exact count, and the share-at-neutral-land model is recorded as having no engine expression today
rather than faked.
