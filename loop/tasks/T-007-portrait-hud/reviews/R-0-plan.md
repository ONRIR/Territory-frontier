# Review R-0-plan - T-007-portrait-hud (plan)

Round: 0
Candidate: f9f07b1a1c
Verdict: REJECT

The plan's design is right and its numbers check out against the code I measured. It cannot be built
as written, though: the arrangement in D-002 and the cap in D-001 are both measured from the band the
fitted map leaves, and nothing in the plan gives `layoutHud` that band. One blocking objection (O-1)
and one minor factual error in a decision record (O-2).

## What changed since the last reviewer turn

- `docs/design/game-design.md`, `docs/protocol/ai-to-ai-loop-spec.md`, `roles/reviewer.md`,
  `implementation.md` and `AGENTS.md` are byte-identical to the versions I read last turn; nothing in
  `docs/` changed in any commit since `1d8acba`.
- T-007's artifacts are new: `plan.md`, `D-001`, `D-002`, `D-003` (plan commit `128e576`, which
  touches nothing outside `loop/tasks/T-007-portrait-hud/`).
- Operator commit `bd547e1` ("orchestrator: close T-004's O-6, and let the Architect carry evidence
  files") - verified, see below.

## The operator commit

`bd547e1` states two changes and makes exactly those two: `loop/config.json` gains one include line
(`loop/tasks/*/evidence/**` under the Architect), and T-004's `O-6` flips `Status: OPEN` to
`RESOLVED` with a note saying the operator is tidying the record and that the finding was closed by
the work and the review. Both are protected paths and neither could ride in a submit, which is what
the commit says. The claims check out against my own runs: the quoted failure, `p2 at 6,5 and p1 at
5,4 overlap`, is what I reproduced last round, and `reviews/R-1.md` on T-006 and `D-004` are where it
says they are. The rule as written says what the order meant - Status is the Reviewer's field, and
the operator writing it as bookkeeping, with the finding credited to the work rather than to the line,
is the same shape as the O-4/O-5 closure at `59003fd`. No defect.

One consequence worth recording: `evidence/**` is now in the Architect's scope, so a future task that
needs a raw transcript can put it in `evidence/` instead of a decision record. T-006's D-004 said the
opposite was true when it was written, and it was right then.

## What I measured myself

I ran the current layout and the current fit rather than trusting the plan's tables, at 390x844 with
`DEMO.padding` 8:

- `layoutHud({ viewport: { width: 390, height: 844 } })` today: leaderboard `262,66,128x253`, card
  `0,554,160x211`, toast `210,593,180x51`, rail `0,66,28x482`, strip `0,0,390x60`, minimap
  `250,650,140x115`, action bar `35,771,320x73`. The leaderboard is 253 = 30% of 844 and its eight row
  boxes are 27 tall, so with two nations the panel is 78 of content in a 253 box: O-8's blank panel is
  real and the plan measures it correctly.
- `fitViewport` at 390x844: the map is drawn at `8, 300.82, 374 x 242.37`. So the top band is
  390x300.82 (117,320 sq px), the bottom 390x300.81, and the two side bands are **8** x 242.37 =
  **1,939** each.
- With the plan's own formula, `content(2) = 78` and `content(8) = 252`; the cap is 234 - 6 - 26 = 202;
  eight rows share 202 into rowH = floor(166/8) = 20. So A1's "eight rows of 20" and "shorter than the
  mockup's 30% share" both hold as the plan states them.

## A1 - the leaderboard's height: the plan meets it

The portrait height is `clamp(content(rows), 142, 202)` with the rows sharing it, 142 is the floor
`MINIMUMS.leaderboard[1]` already declares, landscape keeps the mockup's share, and the row count is
the only new input. With two rows the panel is 142, shorter than 253, and blank below the last row is
zero because the rows take the height; with eight it is 202 and the eight boxes fit inside it. The
three tests the plan names map onto the three sentences of A1, and the landscape half is asserted
against T-003's shares, so A1 is testable and met by construction.

One thing the plan should say and does not: the row count should be clamped to eight. `drawHud`
already draws `rows.slice(0, Math.min(8, snapshot.nations.length))`, so a nine-nation portrait screen
would lay out nine boxes and draw eight - one row's worth of blank under the eighth, which is the limit
A1 sets and not a breach of it, but a row count that can exceed what is ever drawn is a looseness
nobody needs. Not an objection; worth one line in D-001.

## A2 - the bands: the plan cannot build its own arrangement

D-002's rectangles (card `164x234` at `34,66`, leaderboard `180x142`, toast `180x86` at `204,214`) are
all measured from the top band's 234 pixels, and D-001's cap is 234 - 6 - 26. `layoutHud` today takes
`{ viewport }` and imports nothing that knows where the map is, and the plan gives it one new argument,
the row count. So the one input both decisions are computed from is not in the plan's interface. That
is O-1.

The rest of A2 is sound: the top band lands at 93.1% covered with those rectangles (109,200 of
117,320), the bottom band is named in D-003 with reasons and a `Bands named:` line the test parses, and
the side bands are under the 2,000-pixel threshold - though D-003's own numbers for them are wrong,
which is O-2.

## A3 - nothing that is a camera change: the plan meets it

No `src/core/` or `src/render/` change is proposed; the fitted rectangle is read, not recomputed; the
A3 test compares the page's drawn tile extent against `fitViewport` and asserts landscape panel
rectangles against T-003's shares. That is the criterion, tested in both directions.

## Notes, not objections

- The chosen arrangement lowers the bottom band's coverage from 70.5% today to 33.7% and raises the top
  band from 51.2% to 93.1%. A2 permits naming the band that stays open, and D-003 gives three reasons
  with the alternative arrangement measured (60.7/73.8). I checked the arithmetic: both arrangements
  leave at least one band under 90%, so the choice is a design call, and the measured comparison is the
  right way to make it.
- D-003's reason 1 ("a panel filling that space would sit directly under the map's last row") is about
  the 228-pixel gap between the map's lower edge at 543 and the action bar at 771, not about the
  minimap and the bar that already sit in that band. Read that way it is coherent; as written it can be
  misread.
- The plan does not say the page is rebuilt. T-003's A8 test already fails if it is not, so the gate
  covers it.

## Objections

- `objections/O-1-the-layout-is-not-given-the-band-it-arranges-into.md` (blocking)
- `objections/O-2-the-decision-records-left-band-is-one-pixel-narrow.md` (minor)
