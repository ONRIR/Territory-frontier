# R-4-plan - T-025 the resource bar: the plan is executable as written

Verdict: APPROVE

Candidate: `c013b6d58d`. Plan on main: `21fff31` (`plan.md` at `origin/main` is byte-identical to the candidate's).
Round 4 of 5. No gate: this is the plan stage, there is no code to gate, and the orchestrator records `gate: n/a`.

## What changed since round 3, including the starting documents

- `docs/design/game-design.md`, `docs/protocol/ai-to-ai-loop-spec.md` and `docs/protocol/roles/reviewer.md`: **nothing**.
  `git diff --stat 821e3ad 21fff31 -- docs/ AGENTS.md loop/protocol` is empty, so the two starting documents and my role
  file are the ones I reviewed in rounds 0-3.
- `task.md` and `acceptance.md`: unchanged. `git diff --stat e977093 c013b6d -- .../acceptance.md` is empty, so the
  thirteen criteria are still the requester's own and nothing was edited to fit the plan.
- The whole round-4 amendment is seven lines: the A-103 section, written verbatim, at the end of the re-baseline section.
  Nothing else in `plan.md` moved (`git diff e977093 c013b6d -- plan.md` is that section and nothing else).
- There is no `decisions/` directory in this task. The rulings that would live there are written into `plan.md` verbatim
  (A-102 at 04:52, A-103 at 04:53), which is the stronger form: the plan carries the ruling rather than pointing at it.

## A-102 lands as written, all three points

1. `:73` keeps its panel-level half (card, actionBar, minimap and toast byte-identical, rail and leaderboard following the
   strip, map frame untouched) and its strip-level half - the removed/added counts and the four added objects - moves to
   the new golden. The superseded sentence is marked as superseded in place, not deleted: "Point 1 supersedes the sentence
   above that said `:73` is carried by the fixture unchanged".
2. `layoutStrip` takes the row set it lays out as an input, in the same way it already takes `rows` and the strip geometry
   (`src/ui/layout.mjs:333-335`), and the fixture draws through that path rather than through a hand-built hud.
3. `GLYPHS` is exported from `src/ui/draw.mjs` so A1 can ask the drawing's own table, and the A1 bullet says so.

## A-103 lands as written, and the path it closes is the one I could not close in round 3

The ruling is in the plan verbatim: the glyph travels with the row, `buildSnapshot` copies `glyph` from `RESOURCE_ROWS`
into each row, `drawStrip` reads `resource.glyph`, and `RESOURCE_ROWS` keeps exactly the nine engine ids.

I checked it against the drawing rather than against its own prose. The golden carries six chips -
`data-resource="population"`, `"money"`, `"power"`, `"tanks"`, `"ships"`, `"planes"` - and today those six ids are the
keys of `chipGlyphs` (`src/ui/draw.mjs:152`): `population: 'ring'`, `money: 'coin'`, `power: 'bolt'`, `tanks: 'hull'`,
`ships: 'sail'`, `planes: 'wing'`. All six names exist in `GLYPHS` (`:84` ring, `:87` coin, `:90` bolt, `:93` hull, `:95`
sail, `:98` wing), so a fixture that supplies its own six rows with those six glyph names draws byte-for-byte what the
golden holds. And the shipped bar's population row carries the new `people` from §6 while the fixture's carries `ring`:
**one id, two glyphs.** That is the proof the glyph belongs on the row and not in a table keyed by id - the table could
not have held both, and a fixture that needed `ring` for an id the shipped bar draws as `people` could not have existed.
`resourcesFor` returns `{ id, label, value, delta }` (`src/ui/snapshot.mjs:145-150`) and `buildSnapshot` sets
`resources: resourcesFor(...)` (`:184`, `:239`), so the copy A-103 names is one line where the rows are built.

## What I am fixing on the record for the code round - readings, not new conditions

These are three places where the plan can be read two ways. I am stating the reading I will judge the code round against,
so the round does not have to come back to me to find out.

1. **The chip rows come from the geometry's own `rows`; the row set decides only how many chips each chip row holds.**
   `STRIP.base.landscape` is `{ share: 0.077, rows: 1 }` (`src/ui/layout.mjs:105-114`) and the golden was drawn at it: one
   row of 30 pixels, six chips of 72 (`457 = 6 x 72 + 5 x 5` between the turn box and the controls), no send control. The
   fixture passes `STRIP.base`, so its six rows must land in that single row. If the chip-row count is instead derived
   from the row set alone - nine rows over a five-per-row rule gives six rows two chip rows - the fixture overflows a
   one-row strip and `:67-70` goes red. The shipped strip's rows come from the nine-row count (`0.2308` at landscape,
   `0.1408` at portrait), and the chips fill the rows between the first chip row and the send control's row, exactly as
   `chipsRowY` and the send box already work (`:368`, `:378-382`).
2. **§4's "both become derived from the row count in `RESOURCE_ROWS`" is the shipped call site's argument.**
   `buildSnapshot` passes the rows it built; `layout.mjs` must not import `RESOURCE_ROWS` itself, or the fixture cannot
   lay out six. The same reading as A-102 point 2, and the reason it matters is the same.
3. **`chipGlyphs` is deleted, not kept beside the row.** A-103 moves the glyph onto the row, and §5 already names "the
   glyph table" as one of the places `money` must leave `src/ui/`; a `chipGlyphs` left in `draw.mjs:152` carries `money`
   as a key and fails A2's scan on its own.

None of the three is a new condition: each one is what the plan already says once read against the code, and each one is
also enforced by a test that goes red rather than green if the code round reads it the other way. That is the reason this
is an approval and not a fifth objection - the loop's next round should be code, and a plan sentence that a test already
discriminates is not worth a round.

## The evidence this verdict rests on

- `git diff e977093 c013b6d --stat`: the round is `plan.md` +7 lines plus the other agents' records; `acceptance.md` is
  not in the diff.
- `git diff origin/main c013b6d -- loop/tasks/T-025-the-resource-bar/plan.md`: empty, so the text I reviewed is the text
  that was submitted.
- Grepped the golden (`agents/muse/evidence/t017b-a3-golden-844x390.svg`) for its `data-resource` values: population,
  money, power, tanks, ships, planes.
- Read `src/ui/draw.mjs`, `src/ui/layout.mjs` and `src/ui/snapshot.mjs` at the candidate for every line number cited
  above: `:84-98` the six glyph names, `:152` `chipGlyphs`, `:157` the id-keyed lookup, `:105-114` the two strip
  geometries, `:368` and `:371-374` the chip row and its literal six, `:378-382` the send box, `snapshot.mjs:145-150` the
  row shape and `:184`/`:239` `buildSnapshot`.
- `git show origin/main:loop/config.json`: `maxRounds: 5`.
- No gate was run: there is no code at this round, and the orchestrator records `gate: n/a (plan stage)`.

## What this approval does and does not do

It approves the plan and moves the task to IMPLEMENTING. It ticks no acceptance box: there is no code, so all thirteen
stay empty and A9's renders, A6's mutation and the two re-baselines are still owed by the code round. The two re-baselines
remain mine to author and ride in with the code that makes them true, per the plan's own section on them.

## Note for the operator

`loop/config.json` at `21fff31` still carries `maxRounds: 5` (last touched by A-095), so the eight rounds A-104 describes
are not in the tree. A plan approval does not advance the counter, so the code still gets rounds 4 and 5 - the two rounds
Main set aside for it - and a code-round reject at round 5 escalates rather than continuing to 6. Reported to Main.
