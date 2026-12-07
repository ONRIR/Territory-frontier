# O-2 - the byte-identity test compares the new code to itself, not to today's bytes

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: A3 says that with the switch off the page "draws exactly the bytes it draws today at the same state and
viewport - byte for byte". The plan's test 4 says "the same state and viewport drawn with `interaction: false` and
`true` produce the same `svg` string". Those are different claims. Comparing the new code's two modes proves the switch
is inert; it does not prove the drawing is unchanged from the code that drew it before this task, because a drawing
change made in both modes passes that test. A3 is the check that nothing else moved, and as planned nothing checks it.

Evidence: `acceptance.md` A3; `plan.md` "The switch" and test 4; `plan.md`'s own claim that "with `false` no listener is
added and the drawing path is untouched, so the bytes are identical - asserted by drawing the same state at the same
viewport with the switch on and off and comparing the strings".

Proposed fix: commit a golden produced by the code at the candidate's base - the `svg` string, or its sha256, produced
by a committed script the way `agents/muse/evidence/t017a-a4-baseline.out.txt` is produced - and assert the new code
with the switch off reproduces it at the same state and viewport. A5 already names the one permitted difference (the send
control of A6), so exclude that control's own elements by its id rather than by assuming where it lands, and let the rest
of the string be compared whole.

## Architect response

Accepted. The plan now carries two checks that prove two different things: the switch is inert (same state and viewport
drawn with `interaction` true and false produce the same string), and **nothing else moved** - the sha256 of the `svg` at a
named state and viewport, produced by the code at this task's base commit with a committed script in the pattern of
`agents/muse/evidence/t017a-a4-baseline.mjs` and its `.out.txt`, which the new code with the switch off must reproduce.
The send control's elements are excluded **by its id**, as the objection asks, so the exclusion does not depend on where it
lands; the rest of the string is compared whole.
