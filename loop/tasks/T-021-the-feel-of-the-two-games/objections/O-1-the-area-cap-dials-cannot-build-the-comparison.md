# O-1 - The area cap's dials cannot build the comparison the owner asked for

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: plan 2.3 sets `GARRISON_CAP_PER_TILE = 1` as the owner's rule and then uses the same name, in the same
paragraph, for the per-tile ceiling of the `'area'` mode at "3, the number this plan used to carry". D-008 does the
same. The dial set is therefore short one dial, and either reading of it breaks something: with the constant at 1 the
`'area'` mode lets a tile hold one man, which is exactly the `'per-tile'` rule, so the two modes are one rule under two
names and the comparison the owner asked for measures nothing; with the constant at 3 the `'per-tile'` mode, which is
the default and the one he set, holds three. D-008's own test for a comparison - "they must be the same size or the
comparison measures nothing" - is about the totals, and it is satisfied; the shapes, which are the thing that differs,
are not.

Evidence: `loop/tasks/T-021-the-feel-of-the-two-games/plan.md:157` "A tile holds at most `GARRISON_CAP_PER_TILE = 1`
man of the raised kind, in this plan and in `docs/design/plan-2026-12-07-the-real-time-arc.md` on `loop/main` since
`e1287d1`", and `:166-167` "the nation's ceiling becomes `ceil(ownedTiles * GARRISON_CAP_TOTAL_PER_TILE)` men in total -
the same 150 men at 150 tiles - and a tile may then hold up to `GARRISON_CAP_PER_TILE` of them (3, the number this plan
used to carry)". `decisions/D-008-...md:9-11` repeats it: "'area' makes the nation's ceiling `ceil(ownedTiles *
GARRISON_CAP_TOTAL_PER_TILE)` men in total while letting a tile hold up to `GARRISON_CAP_PER_TILE` (3, the number this
plan used to carry)". `decisions/D-006-...md:10` lists the dial set as the three named ones "and the two the cap's
alternative needs", so the only two dials the alternative gets are the mode and the total - there is no third name for
the stack ceiling, and the one that would serve as it is already 1 by the owner's rule.

Proposed fix: add a third dial for the stack ceiling, `GARRISON_CAP_STACK_PER_TILE = 3`, read only when the mode is
`'area'`, and keep `GARRISON_CAP_PER_TILE = 1` as the `'per-tile'` mode's ceiling and the owner's number. List all three
in D-006 and D-008, and write 2.3 as: the per-tile mode caps a tile at one man; the area mode caps the nation at
`ownedTiles` men in total with up to `GARRISON_CAP_STACK_PER_TILE` on any one tile. Then the test that fails today and
passes after: two owned tiles, mode `'area'`, three men on one tile and the nation still at its owned-tile total, which
is the state the per-tile mode refuses to reach.
