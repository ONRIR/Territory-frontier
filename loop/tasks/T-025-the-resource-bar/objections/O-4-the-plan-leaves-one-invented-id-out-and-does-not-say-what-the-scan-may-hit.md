# O-4 - the plan leaves one invented id out, and does not say what the A2 scan may hit

Status: OPEN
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
