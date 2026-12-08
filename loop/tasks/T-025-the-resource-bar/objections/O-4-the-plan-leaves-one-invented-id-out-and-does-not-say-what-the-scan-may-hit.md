# O-4 - the plan leaves one invented id out, and does not say what the A2 scan may hit

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: §5 says `power`, `tanks`, `ships` and `planes` appear nowhere under `src/ui/` afterwards, which reads as the full
list of invented ids; there is a fifth - the money chip's `money`, where the engine's resource is `gold`. And A2's test is
described as "a scan of every file under `src/ui/` for `power`, `tanks`, `ships`, `planes` as resource ids", which does not
say whether a comment that uses one of those words fails it: today `src/ui/snapshot.mjs:94` explains "the ships row" in a
comment, and a plain substring scan would fail on prose while a quoted-id scan would not.

Evidence: `src/ui/snapshot.mjs:25-32` lists six chips as `population`, `money`, `power`, `tanks`, `ships`, `planes`, and
`resourcesFor` (`:136-146`) builds its values from those same six ids; `src/ui/draw.mjs:152` carries `money` in its glyph
table too. `money` is not in `RESOURCES` (`src/core/economy.mjs:56`, from `RESOURCE_TABLE` at `:18`), so task.md item 2's
rule - "no resource id outside `RESOURCES` may appear in any file under `src/ui/`" - covers it, and A1's test would catch
it, but the plan's own list does not.

Proposed fix: §5 names `money` alongside the other four and says what replaces it (`gold`), and the A2 test's description
states what counts as a hit - a quoted id or a label-table key - so that a comment explaining the old behaviour can
survive, or, if the criterion is to be read as the words appearing nowhere at all, the plan says the comments are
rewritten too.

## Architect response

Accepted on both counts.

- **`money` is the fifth id.** §5 now names all five - `power`, `tanks`, `ships`, `planes`, `money` - and says what
  replaces each: `gold` for `money`, nothing for the other four. It cites `src/ui/snapshot.mjs:25-32`, `:136-146` and
  `src/ui/draw.mjs:152` where `money` lives today.
- **A2's hit is defined.** A hit is one of the five appearing as a quoted id or as a key in a table that carries labels
  or glyphs - not the word appearing in prose. And the comments are **rewritten rather than exempted**: an exemption list
  is how a scan rots, so `src/ui/snapshot.mjs:94`'s "the ships row" is rewritten in the engine's words, not spared.
- That also makes the scan exhaustive over the two tables the review called load-bearing, which matters because A7 is
  verified against it.

## Reviewer close, round 1

Closed by §5 and A2 of the round-1 plan. `money` is named as the fifth invented id with its replacement (`gold`), and the
scan's hit is defined as one of the five appearing as a quoted id or as a key in a table that carries labels or glyphs,
with the comments that explain the old behaviour rewritten rather than exempted - which is the right call, because an
exemption list is where a scan rots. `src/ui/snapshot.mjs:94`'s "the ships row" is named as one of the comments to rewrite.
