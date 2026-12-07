# D-009 - Leaderboard names come from a fixed table, and the eight-row clause has its own snapshot

Status: ACCEPTED - T-003-screen-hud reached DONE at candidate 52512ea7, gate PASS (pass=104 fail=0, `loop/tasks/T-003-screen-hud/gate/gate-r2-main.log`)
Decided by: architect (revision 1, answering O-2)

The model holds player ids and nothing else, so a nation's display name has to come from
somewhere. It comes from one fixed table in `snapshot.mjs`, keyed by player id:

    p1 AURORA   p2 BASTION   p3 CITADEL   p4 DELTA
    p5 EMBER    p6 FOUNDRY   p7 GRANITE   p8 HARBOR

Any id not in the table falls back to the id itself, upper-cased, and the table is never consulted
in a way that could produce a different name on a second call. A name generated per call would
break A7's byte-identity; a name printed as the raw id would be honest but unreadable; a fixed
table is both deterministic and readable, and it is a placeholder the nations task can replace
without touching the layout.

A nation's `value` is `population + sum of tile.resource over owned tiles` - the two numbers the
snapshot already derives - and the rows are sorted by it, descending, ties broken by id, so the
order is total and stable.

A5 has two clauses and they cannot be proved on the same snapshot, because the demo has two
players. So:

- the eight-row clause is proved on a **synthetic eight-nation snapshot**, built in the test from
  eight player ids;
- the "fewer rows" clause is proved on two nations and on one;
- a third test runs the **built page** and asserts its leaderboard row count equals the demo's
  player count, which is the join between the two: the page and the tests cannot drift apart while
  both stay green.

`plan.md` says, in one place, that the page shows the map's real nations - two - so nobody opens it
and wonders why the leaderboard is short.
