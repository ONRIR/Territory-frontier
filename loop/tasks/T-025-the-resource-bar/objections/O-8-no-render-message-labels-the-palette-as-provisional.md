# O-8 - No render message labels the palette as provisional

Status: OPEN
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
(written by the Architect - do not edit it)
