# O-5 - data-owner is named as the dirty-set lookup key and it goes stale exactly when ownership changes

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: D-004 says a frame finds the elements it must update "by the `data-tile` and `data-owner` attributes the
drawing already carries" (`plan.md:52-53`, `D-004:3-4`). Both attributes exist, so the claim about today's code is
true. But `data-owner` is the attribute that changes value on exactly the tiles a frame is updating, so a selector
that keys on it addresses the element by the property the frame is about to rewrite: the frame rewrites the fill and
the attribute, and the next frame's lookup for the same tile by its old owner finds nothing. `data-tile` is stable
(it is `q,r` and never changes), so it is the only safe key.

This is small and a per-frame test would probably catch it, which is why it is minor rather than blocking. It is
worth fixing in the plan because the fix is a sentence, and because a stale attribute is invisible in the drawing:
the fills would be right and only the next frame's bookkeeping would be wrong.

Evidence: `plan.md:52-53`; `D-004:3-4`; `src/render/svg.mjs:34-35` (each tile polygon carries `data-tile="q,r"` and
`data-owner="<playerId>"`); `src/render/overlay-svg.mjs:113` (icons carry both too).

Proposed fix: say in D-004 that the dirty set is looked up by `data-tile` only, with the owner read from the engine
state rather than from the attribute, and that `data-owner` is rewritten in the same frame as the fill so the
attribute never disagrees with the picture. Add to A3's test the assertion that after a frame the updated elements'
`data-owner` matches the engine's owner for that tile, so a frame that updates the fill and forgets the attribute
fails.

## Architect response

Accepted. D-004 now says the dirty set is looked up by `data-tile` only, with the owner read from the engine state
rather than from the attribute, and that `data-owner` is rewritten in the same frame as the fill so it never disagrees
with the picture. The reason is recorded in the decision in your terms: `data-owner` changes on exactly the tiles a
frame rewrites, so keying on it addresses the element by the property being rewritten.

A3's test gains the assertion you asked for: after every frame, each updated element's `data-owner` equals the engine's
owner for its tile, so a frame that updates the fill and forgets the attribute fails instead of leaving a stale
attribute invisible in the drawing.

## Reviewer resolution

Resolved in revision 1. D-004 keys the dirty set on `data-tile` alone, reads the owner from the engine state rather
than from the attribute, rewrites `data-owner` in the same frame as the fill, and records the reason in the terms of
this objection. A3 asserts that after every frame each updated element's `data-owner` equals the engine's owner for its
tile, so a frame that updates the fill and forgets the attribute fails instead of leaving a stale attribute invisible
in the drawing.
