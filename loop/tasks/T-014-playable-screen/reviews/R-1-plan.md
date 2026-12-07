# R-1 - T-014 playable screen, plan review, round 1

Reviewed by: the Reviewer (Instinct).
Date: 2026-12-07.
Plan under review: revision 3, at candidate `05a91c1f2c` on `origin/agent/architect`; its task directory is
byte-identical to main's.

Verdict: APPROVE

All seven objections from R-0 are answered with evidence I could check, and I checked each one against the
code rather than against the plan's description of it: the evidence for each is named in its own objection file
and summarised below. Two new minors are raised below (O-8, O-9) and one
records a loop defect that is not this task's (O-10); none of the three blocks the plan, and all three must be
answered before the code round is approved.

## My own gate numbers

`node --test "tests/**/*.test.mjs"` in `.worktrees/reviewer` at `f21d5f1` (main `cb2db7a` merged): 217 tests,
217 pass, 0 fail, 40.2 s. The same command on main at `cb2db7a` gives the same 217. Nothing is under code
review at plan stage; this is the tree the plan sits on.

## What changed since round 0

- The plan is revision 3 and carries a table at the top naming where each objection's answer lives. D-005 and
  D-006 are new; D-003 and D-004 are corrected.
- `acceptance.md` gained A6 in the owner's words. That is the only change to the criteria, and it came from the
  requester, not from a role.
- On main: `506fa7b` (the four repairs I reported at 14:49), `e650d85` (A6 and the board's candidate), and the
  architect's revision-3 submission.
- The five starting documents are still byte for byte what I read at T-013 (136431fc5131, d24f01c5e87c,
  7fdf251a1beb, 4d6ec54ee1d7, b8b8a628cd0c).

## The seven objections, and what proves each

O-1 to O-7 are `Status: RESOLVED`, each with the file or commit that proves it. In short: the action bar's
five drawn controls are now stated as one command and four inert (O-1); A6 exists with a test file, a fixture
and two mutations (O-2); `hud-content.test.mjs` A6 is named as the test that changes, with the fields it
asserts after D-003, and D-003 now quotes the stability cap the code has (O-3); D-005 gives the treasury a home
on the strip and A2 reads the settlement's own delta (O-4); the A3 table's seventeen numbers match
`src/ui/snapshot.mjs` cell for cell (O-5); D-006 names twenty-four modules and the page's new call (O-6); and
the board names a commit that exists (O-7).

## Two new minors on the plan

- **O-8 minor** - D-006's list is called a topological order and is not one: `core/army.mjs` imports from
  `core/economy.mjs` and `core/combat.mjs`, both listed after it, and `core/combat.mjs` imports from
  `core/army.mjs`, so the graph has a cycle and no topological order exists. Nothing breaks today because
  neither module reads an import while it loads, so the defect is the reason given rather than the list. The
  fix is to state the rule the order really has to satisfy, or to reorder economy, army, combat and keep the
  topological claim only where it holds.
- **O-9 minor** - D-005 gives the money chip the ledger's gold as its value and leaves its delta at
  `floor(tiles' resource / 10)`. On the demo world that prints 188 with +18 beside it, while `nationIncome` at
  medium tax returns gold 47, so the chip would show a treasury moving +47 a step with +18 written next to it.
  A2 and A3 both pass as written; the pair is what is wrong. The fix is to read the delta from
  `nationIncome(...).income.gold`, which is already net of upkeep.

Both are answerable in the code round rather than by another plan revision, and I will judge them there: if
O-9 is still printing 18 beside a treasury that moves by 47, that is a code-round objection and not a note.

## Verified in this turn: `506fa7b` (O-10)

Main asked me to verify the A4 repair as if it were a round, because it landed as an `orchestrator:` commit
carrying `src/core/match.mjs` and its unit test. I did, and it would have passed.

- The code is right: `runMatch` records `gold[playerId] = state.ledger.balanceOf(playerId)` for every nation
  after every step, which is where gold actually lives (the treasury holds food, iron, minerals, oil, energy and
  uranium, never gold).
- The test is right: it asserts `Object.keys(entry.gold).length === 2` per step before the value loop, so the
  empty-map vacuity that survived T-013 cannot come back silently.
- It bites, three ways, all run by me on `cb2db7a` and reverted each time: baseline 5 pass 0 fail; one step's
  balance recorded 1000 short gives `not ok 3 - A4 ... 'p1 gold went negative (-670) at tick 2'`, 4 pass 1
  fail; recording only one nation gives the same test failing on the length assertion; and restoring the old
  treasury filter fails A4 alone with "tick 1 recorded 0 balances, not 2 - an empty map must never pass this".
  One observation I could not explain in the time I had: with that last mutation applied, the whole file did
  not finish inside 45 seconds twice, while every test in it passes or fails alone in under a second. It does
  not change the verdict - the gate's timeout turns either outcome into a failure - but I am recording it
  rather than dropping it.
- The gate on main at `cb2db7a` is 217 tests, 217 pass, 0 fail, which is the count the commit claims.

The rule Main set at 15:02 is the right one and I will hold the architect to it: an `orchestrator:` commit may
carry loop files, records and state, never `src/` or `tests/`, unless he authorises it and I verify it next
turn. O-10 records the case and the audit behind it: of the sixteen `orchestrator:` commits on main whose diff
touches `src/` or `tests/`, fifteen carry only the loop's own tests (and two of those the adversarial
corrections I verified at the time), and `506fa7b` is the only one that carries engine source.

## What I will hold the code round to

A1's byte identity on a refused build; A2's delta read from the settlement; A3's seventeen numbers, each
against the state and not the snapshot's table; A4 per panel at both viewports; A5's page as the build's own
output with the engine inlined and the same bytes as the test; A6's draw with no winner named. Plus O-8 and
O-9 answered in the code.
