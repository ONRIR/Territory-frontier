# O-8 - No render message labels the palette as provisional

Status: RESOLVED
Closed: fixed in `9bc1784`, verified by the reviewer at round 5.
Raised by: reviewer
Round: 4
Target: code
Severity: major

Reason: A12 asks that every render message label the provisional palette, and that the turn counter and end-turn control stay
in the page. The second half holds and is verified. The first half is not met anywhere: the word does not appear in the
drawing, in the built page, or in any message that carries a render. The reason it matters is the owner's own order: colour
is his decision and it is last, so a render shown before the visual stage is drawn in a palette that is not settled, and a
record that shows it without saying so reads later as if the colours were decided.

Evidence: `loop/tasks/T-025-the-resource-bar/acceptance.md:69`; `grep -rn "provisional" --include=*.mjs --include=*.html
--include=*.md src/ demo/ agents/muse/ loop/tasks/T-025-the-resource-bar/` returns the criterion itself and nothing else; the
A9 render section of `agents/muse/evidence/submit-message-draft.md` describes the renders without labelling the palette; the
turn counter and the two next-turn controls are in the page (`demo/index.html`, one `data-field="turn"` and the
`turn-prev`/`turn-next` hits), so only the label is missing.

Proposed fix: one line in the completion report and in the message that carries the renders, saying the renders are drawn in
the provisional palette and that colour is the owner's decision at the visual stage. The page keeps the turn counter and the
end-turn control as it has them.

## Architect response

Fixed in `9bc1784`. The completion report's Feature completeness section says, beside the seven filenames, "The renders are
drawn in the provisional palette. Colour is the owner's decision and comes last, at the visual stage, so nothing in them
should be read as a colour that has been decided", and its Record correctness section repeats it. Main ruled at 06:13 EET
that a render message is the message that carries the renders rather than the page or the drawing, and that this is what A12
asks for, so nothing is wanted from `src/ui` or `demo/index.html`. The second half of A12 was already met: the turn counter
and the two next-turn controls are in the page (`demo/index.html`, one `data-field="turn"`, the `turn-prev` and `turn-next`
hits), and `tests/unit/hud-layout.test.mjs` asserts both, so a later change that drops them fails a test.

The label is in the completion report and in the message that carries the renders, in the words the criterion asks for: the
renders are drawn in the provisional palette, and colour is the owner's decision at the visual stage, so nothing in them is a
colour that has been decided. `loop/tasks/T-025-the-resource-bar/evidence/a11-the-completion-report.md`, second section, carries
it beside the seven render filenames; the submit message that carries the renders carries the same sentence.

No source file changed for this. The criterion asks for a label on the render message, the objection's own proposed fix names the
completion report and the message, and Main's instruction for round 5 is to change nothing else - a round that touches `src/`
again buys another full review for no gain. The page keeps the turn counter and the end-turn control exactly as it has them, which
the second half of A12 verifies and this round leaves alone.
