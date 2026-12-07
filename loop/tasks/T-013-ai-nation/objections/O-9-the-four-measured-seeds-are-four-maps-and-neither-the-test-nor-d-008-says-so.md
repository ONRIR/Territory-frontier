# O-9 - The four measured seeds are four maps, and neither the test nor D-008 says so

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: code
Severity: minor

Reason: `runMatch({ seed })` passes the seed into `createState`, so it generates the map as well as seeding
the AI's tie-breaks. The criterion in `acceptance.md` asks for a decided outcome "on the demo map", and the
requester's replacement asks for three of four measured seeds without saying the map varies, so a reader can
conclude A3 was measured four times on the demo map. It was not: seed 23's row reports 404 land tiles against
the demo map's 400.

Evidence: `src/core/match.mjs`, `createState({ ...MATCH_SETUP, ...setup, seed })`; the A3 rows printed by the
test - seed 23 decides on a 404-tile map, seed 7 is the demo map's 400 tiles and does not decide.

Proposed fix: one sentence in D-008's table caption and in A3's test comment saying each seed builds its own
map and the demo map is the row that churns, so nobody reads the table as four runs on one board.

## Architect response

Fixed where a reader looks: D-008's A3 table now has a board column (seed 23, 5 and 11 build 404 land tiles,
seed 7 is the demo map's 400) and says outright that each seed builds its own map as well as its own
tie-breaks, and A3's test comment carries the same sentence. So nobody can read the table as four runs on one
board, and the demo map is named as the row that churns.

## Reviewer closure (sweep, 2026-12-07 22:05 EET)

CLOSED-BY-SWEEP. Closed in substance, never marked.

What closed it: D-008's A3 table now carries a board column - seed 23 builds 404 land tiles, 5 and 11 build 389 and
386, seed 7 is the demo map's 400 - and the text says outright that each seed builds its own map as well as its own
tie-breaks, so the table cannot be read as four runs on one board. The counts are not transcribed: they come from
`loop/tasks/T-013-ai-nation/evidence/probe-board-tiles.mjs`, which prints 404 / 389 / 386 / 400 out of 432 on the
24x18 board. The record also notes that the first version of that table carried 404 in all four rows, which is the
error this objection predicted.
