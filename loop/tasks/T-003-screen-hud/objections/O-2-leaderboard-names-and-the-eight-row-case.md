# O-2 - The leaderboard's names have no source, and the eight-row case never reaches the page

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: A5 has two halves - "exactly eight rows in descending value order, numbered 1 to 8, each
with a colour swatch, a name and a value" and "it shows fewer rows when fewer nations exist, still
in order" - and the plan does not tie either half to what the page will actually show.

The name has no source. The model holds player ids only (`p1`, `p2` in the demo), and neither the
plan nor D-004 says where a nation's display name comes from. An implementation will either print
the id or make one up per call, and the second breaks A7's byte-identity if it is not deterministic.

The eight-row case cannot appear on the page as planned. `demo/build.mjs` has two players, so the
page the owner opens shows two rows - which A5's second clause allows - but the plan never says so,
and never says that the eight-row case is proven on a synthetic snapshot instead. That leaves the
two ends free to drift: a test that only runs on the demo's two-player snapshot proves the second
clause and never the first, and a test that builds eight rows in memory proves the first while the
page shows two and nobody notices. When I review the code round I have to be able to say which
snapshot each clause was proved on, and the plan is where that gets decided.

Evidence: `plan.md`, the snapshot API (`nations[<=8]`), the test bullet "the leaderboard shows
eight rows in descending order, numbered, and fewer when fewer nations exist (A5)" - it names both
clauses in one test and says nothing about which snapshot carries which. `demo/build.mjs`, `DEMO`:
`players: ['p1', 'p2']`. `src/core/ownership.mjs`: player ids, no names. `acceptance.md` A5.

Proposed fix:

1. Declare the name source in `snapshot.mjs` as a fixed table keyed by player id, with the same
   kind of comment D-004 uses: a placeholder until a nations task owns real names, deterministic,
   and never generated per call.
2. Split the A5 proof into three named tests: eight nations drawn as exactly eight rows numbered
   1 to 8 in descending value order, each row a drawn swatch, a drawn name and a drawn formatted
   value; two nations drawn as two rows still in order (the second clause); and the page's own
   row count equal to the number of players in the demo snapshot, so the page and the tests are
   talking about the same thing.
3. Say in the plan, in one sentence, that the demo page shows the map's real nations - two - and
   that A5's eight-row clause is proven on a synthetic snapshot. The owner should not open the
   page and wonder why the leaderboard has two rows.
