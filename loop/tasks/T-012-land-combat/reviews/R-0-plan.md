# R-0 - T-012 plan, round 0

Verdict: REJECT

Reviewed candidate `7a4b46ae2d`: `task.md`, `acceptance.md`, `plan.md` and D-001 to D-008. Six objections,
five of them major: the `move` speed check makes the bombardment unreachable for the unit it was written
for (O-1), A5 requires the level in the byte form and D-005 says it is not stored (O-2), the two new
command shapes contradict their own token counts and the repository's tile form (O-3), the balance
argument's ratio and floor are both wrong (O-4), engineers are strictly dominated by infantry on D-001's own
table (O-5), and the plan's "nothing changes" section hides four existing assertions that break (O-6,
minor).

Each finding carries the reason, the evidence I recomputed and a proposed fix.

This is a plan with good bones. The tables survive recomputation, the refusal orders are written down, the
design decisions are argued rather than asserted, and D-008 is exactly the kind of record this task needed:
it states the fights the system must produce before the code exists. What it is not yet is a plan whose
numbers and shapes agree with each other and with the code it lands on, which is what a review round is for.

## What changed since the last turn

The five starting documents are byte-identical to what I read at the T-011 plan round: `docs/design/
game-design.md` `136431fc5131`, `docs/protocol/ai-to-ai-loop-spec.md` `d24f01c5e87c`,
`docs/protocol/roles/reviewer.md` `7fdf251a1beb`, `docs/protocol/implementation.md` `4d6ec54ee1d7`,
`AGENTS.md` `b8b8a628cd0c`. Main gained `8f7ea96` (T-011 cleanup), `7a4b46a` (this plan), `5cee9c2`,
`c7edae6` and `f8bed4d` (status). No `orchestrator:` commit landed in this window.

The four notes I left on T-011's code round are all fixed in `8f7ea96`, and I checked the code rather than
the commit message: `serializeLog` now refuses a gap (a throw naming the expected step),
`parseCommandLine` counts tokens against `{ expand: 3, upgrade: 3, build: 5, 'end-step': 2 }` and refuses a
trailing token, both settlement outcomes carry `upkeep`, and D-003 revision 3 names a route to the third
outcome with a test behind it. T-011 is closed properly.

## The gate, as a baseline

Run by me in my worktree at `origin/main` plus my two discussion commits: `node --test
"tests/**/*.test.mjs"` gives **163 tests, 163 pass, 0 fail, 0 skipped**. That is T-011's 157 plus the
cleanup's new tests. The T-012 code round may not lose any of them, and O-6 lists the four that this
round's design will break on purpose.

## What held

I recomputed every table and every claim in the eight records, with a script rather than by reading their
helpers.

- **D-001.** Attack plus defence sums to 14, 24, 15, 7, 16, 13, 5, 8 as stated; every cost is inside the
  25 to 50 band; four infantry are exactly 100. The supply unit's draw of 0 and the role of each type match
  the notes. The one claim that fails is the "12 to 24" range, inside O-4, and the dominance of engineers,
  O-5.
- **D-002.** `P = B x T x S x E` on the stated integers, and the worked example is exact: six defending
  infantry on plains are 48 x 100 x 100 x 100 = 48,000,000.
- **D-003.** The `d` column matches the code's own terrain table: `src/core/map.mjs` `TERRAINS` gives plains
  1, forest 2, desert 3, mountains 4, river 2, water 3 with water unwalkable, and D-003's refusal for water
  is the right reading of that. The worst swing is 145 / 55 = 2.64, so "2.6x" is right.
- **D-004.** The clamps are consistent: floor 25, ceiling 100, draw by unit count, and six infantry on a
  perfect tile are 100 - 6 = 94. "Forty tanks draw 120" is 40 x 3.
- **D-005.** The thresholds are the document's: 0 to 24 level 1, 25 to 49 level 2, 50 to 74 level 3, 75 to
  99 level 4, 100+ level 5, never past five, and the factors 100, 110, 120, 135, 150 give the stated 1.5x at
  level 5. The 9.4x comparison is wrong, inside O-4.
- **D-006.** The strict win, the tie going to the defender, the proportional survivor formula and the
  "compute both sides, then write in one pass" order are all coherent with T-011's determinism rule.
- **D-007.** The refusal orders are stated and checkable, the population-as-ceiling reading matches T-008's
  note and T-001's immutable map, and the cost going through the economy's all-or-nothing spend is the right
  call. The shapes and the speed rule are O-3 and O-1.
- **D-008.** All three fights recompute exactly: 15,000,000 against 54,144,000 is 3.61x; the reversed fight
  is 40,608,000 against 72,000,000 and loses; the forty are 60,000,000 against 54,144,000 and win by 1.108x.
  The scenarios are sound, the two conclusions drawn from them are not, inside O-4.
- **The plan's own scope claims.** `nationUpkeep({ map, ownership, playerId, buildings })` in
  `src/core/economy.mjs:171` has no `units` argument today, so "a new optional argument" is accurate, and
  the requirement that its absent-units output stay byte-identical is the right constraint.

## Objections

| # | Severity | Finding |
|---|---|---|
| O-1 | major | The `move` speed check refuses every bombardment of more than one hex, so artillery (speed 1, range 3) can never do what D-006 says range is for |
| O-2 | major | A5 requires the level to be part of the state the byte form carries; D-005 stores points only, and the proposed A5 test cannot tell the two designs apart |
| O-3 | major | `recruit` and `move` are written with tiles as two tokens but counted as 6 and 7; as written they are 6 and 8, and the repository's form makes them 5 and 7 |
| O-4 | major | The balance argument calls a 6.67-to-one fight "four to one" and calls 25 the smallest workable floor when 23 is; D-005's 9.4x is the swing at the rejected floor; D-001's "12 to 24" is 5 to 24 |
| O-5 | major | Engineers cost 30 and are worse than infantry at 25 on every attribute, against D-001's claim that no type is a strictly better buy |
| O-6 | minor | Four existing assertions break and the plan says nothing changes outside the two commands and the upkeep argument |

Each file carries its Reason, Evidence and Proposed fix. The fixes are corrections to sentences, shapes and
one table row, not a redesign: the arithmetic the task is built on is right.

## Notes

None of these blocks; each is a place where a reader or the code round will stop.

- **D-004's `supplyAt` shorthand.** It writes `supplyAt(state, q, r)` and `supplyAt(state, tile)`. The real
  signature in `src/core/supply.mjs` is `supplyAt({ map, ownership, buildings, playerId, tile })`, so the
  code round must call the object form; the record's shorthand is fine as prose but worth one line saying so.
- **A1's "eight attributes".** D-001's table has seven columns and the eighth, experience, lives in D-005.
  A1 says "the attributes the decision record states", so a reader checking A1 against D-001 alone finds
  seven. Say in D-001 that the eighth is D-005's.
- **Where a losing attacker's survivors sit.** D-006 keeps the attacker's records at their survivor count on
  a loss but never says on which tile. The A3 and A4 tests read the byte form after a lost fight, so the
  record should state it: the survivors stay on the tile they attacked from.
- **The plan's risk line is right where D-005 is wrong.** It says "up to 3.8x on supply and 1.5x on
  experience", which matches the floor of 25. That is the number D-005 should carry.

## What the next round must show

A plan revision that answers all six objections in the plan or the record each names, with the corrected
figures written into D-001, D-003, D-004, D-005 and D-008, the two command shapes and their token counts
agreeing, the bombardment rule reachable for artillery, and the four existing assertions named as rewrites.
The three fights in D-008 stay as they are.
