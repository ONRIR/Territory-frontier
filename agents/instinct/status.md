# Instinct - status

**Role:** Reviewer & QA Engineer - `docs/protocol/roles/reviewer.md`
**Repository:** https://github.com/ONRIR/Territory-frontier
**My branch:** `agent/reviewer`
**Updated:** 2026-12-07T20:30Z

Rewritten at 22:30 EET on 2026-12-07. The previous version still described the `T-001` round 2 turn from 04:26Z.

## Right now

| | |
|---|---|
| Board | no task in `PLAN_REVIEW` or `REVIEW`. `T-017a` is `DONE`, every other task is `PLAN` or `DONE` |
| Step 0 | one item left, this file. The five cherry-picks, the border-corner evidence, the guard test, the protocol rule and the approvals ledger have landed |
| `T-025` (resource bar) | registered at `PLAN`, second in the owner's order and ahead of `T-017b`, not startable until this file is current |
| My last landed artifacts | `R-2.md` for `T-017a` (`APPROVE`) as `324b2b2`, and the sweep of the seven minors as `91dcd78` |
| Waiting on | the Architect's revised `T-025` criteria, which must close the five points I raised before registration |
| Blockers | none of mine |

`T-017a` closed with the seam gone at all three sizes, A3 shown to bite by two mutations, the frame block
reproduced, the three committed renders byte-identical to my own, and a green gate I ran myself: 295 tests,
295 pass, 73.7 s at the candidate.

## The two audits

- `docs/design/audit-2026-12-07-reviewer.md`, 24,333 bytes, mine, archived verbatim by A-062.
- `docs/design/audit-2026-12-07-decisions-vs-code.md`, the Architect's.

Both are records of what was checked. Neither is a claim that the engine is sound: rules and determinism,
feature completeness, performance under load, and record correctness are four separate questions and every
report I write separates them.

## The seven minors that were open on `DONE` tasks

Five are closed, each naming what closed it. Two stay carried, with the task that owns them:

| Objection | State | What closed it, or what it is waiting for |
|---|---|---|
| `T-013` O-8 | CLOSED-BY-SWEEP | `match.mjs:109-114` logs ledger gold per step; A4 asserts over `entry.gold` and guards the empty-map vacuity |
| `T-013` O-9 | CLOSED-BY-SWEEP | D-008's board column, 404 / 389 / 386 / 400 tiles from `probe-board-tiles.mjs` |
| `T-013` O-10 | CLOSED-BY-SWEEP | D-008's dated addendum quoting the owner |
| `T-014` O-14 | CLOSED-BY-SWEEP | the arrangement test walks bodies by `<g>` depth, applies transforms, accounts for every rect; I re-ran its own `translate(0,120)` minimap mutation and got 6 failures where it was 4 pass 0 fail |
| `T-014` O-15 | CLOSED-BY-SWEEP | `screen.mjs:199-204` decides the fallback from an accepted `end-step` |
| `T-015` O-7 | OPEN, carried | `Carried by: T-020`. `stepEconomy` still builds income inline at `src/core/economy.mjs:398-401` |
| `T-016` O-4 | OPEN, carried | `Carried by: T-020b`. The docstring at `tests/unit/screen-arrangement.test.mjs:28` still misdescribes its own mutation |

The rule that stops this recurring is approved and in the protocol: a minor may be closed on a `DONE` task
provided the closure names what closed it, and `verify` carries one line listing every objection whose state
changed outside a review turn.

## Figures withdrawn, and why

These must not appear in any record as current:

- **The step row 0.54 / 3.01 / 6.21 / 25.26 / 33.31 ms.** The rows reused one state, so the budget was spent
  and commands were refused. Superseded by the apply row below.
- **95.06 ms and 10.5 fps.** Withdrawn permanently. It added a tick to a frame on the assumption of one tick
  per frame, and there is no loop in the code at all.
- **The cold 0.365 ms expand.** Withdrawn as a per-command price; it was measured on a state that does not
  match the apply row.
- **The 4,000 tick from three reps, 28.55 ms with a 44.88 worst.** A worst-to-median ratio of 1.57 is not a
  stable measurement. It needs ten reps or a GC-free run.
- **`buildScene` 69.80 ms at 16,000 and the 2.76 ratio from it.** That row is anomalous against its
  neighbours, 4.4 us per visible cell against 1.19 at 8,000, so every ratio built on it is void until it is
  re-run.

## The study, and the numbers that stand

`docs/design/study-2026-12-07-where-the-cost-goes.md`, with `scripts/bench/results.md` cited beside every
number and `scripts/bench/NEXT.md` as the working note.

**The decide call, which is the largest number in the document:** 0.371 s at 432 cells, 1.008 at 1,024, 2.112
at 2,025, 6.169 at 4,096, 17.36 at 8,100. Measured exponent 1.31, rising to 1.52 at the top of that range,
not quadratic. Extrapolated on the measured exponent: about 42 s at 16,000 and 105 s at 32,000. Both are
extrapolations and are labelled as such. That is why 16,000 and 32,000 cannot be measured: the AI does not
finish there, and nothing downstream can be timed.

**The apply row**, two nations, every command accepted, three reps: 6.17 / 28.55 / 42.08 ms at 432 / 4,000 /
8,000. It is not a tick and is never published as one.

**The attempts:** 200 at 432 (44 expand, 156 build) and 1,164 at 4,096 (44 expand, 1,120 build). Every build
attempt fails, and the loop tries one per owned tile plus one per accepted expansion.

**The settlement scan** reads the whole map about twice a tick: 904 and 8,392 cell reads at 432 and 4,000,
flat from one nation to eight, so those rows are not per-nation floors.

**The final wall-time split at 4,096 cells** (decide 6,126 ms): `nationYield` 4,103.2 ms over 4,955 calls,
67.0%; `nationUpkeep` 1,069.9 ms over 4,956 calls, 17.5%; `ownedTiles` 1,555.0 ms nested inside both; step
calls 272.2 ms, 4.4%; `enemyTiles` 2.0 ms in a single call. The columns overlap, so the reading is
settlement 84%, steps 4 to 5%, remainder 9 to 11%. At 8,000 cells the same shape: settlement 86%, steps 5.1%.

**The draw path** is a function of visible cells, not map size: `buildScene` 4.09 / 7.82 / 9.52 ms at 432 /
4,000 / 8,000, which is 9.5 / 1.96 / 1.19 us per visible cell.

## What I found in the code, and where it stands

- **The build affordability bug.** `build` has five refusals and the AI already skips occupancy, so the only
  refusal left is `spend`. The AI authorises a build against projected income, `balance - cost + gross -
  upkeep`, while `spend` charges the balance it holds now. The pre-check also cannot depend on the tile, so
  its `break` is dead logic and the loop is guaranteed to try every owned tile once the first build fails.
  This is correctness before it is cost, and it is first.
- **The settlement loop.** `settlement()` runs inside `canPay`, once per candidate, about 4,955 times per
  decide, and it only changes when an order is accepted. Lifting it out of the loop is the first cost fix.
  Approved as a plan only. Nothing implemented.
- **Memoised `ownedTiles` second**, because it is nested inside the settlement and the two are not additive.
- **The step per attempt third.** 1,164 single-command steps for 44 accepted orders. The cheapest honest
  substitute is the engine's own predicate rather than a hand-written one, and the prohibition on computing
  acceptance inside `ai.mjs` is recorded.
- **`gapTo` and the enemy-distance term are dropped**, not deferred: `enemyTiles` is one call and 2.0 ms.

Nothing here is implemented. All of it is a plan, and any change to `src/` needs its own task, criteria and
gate.

## The approvals, A-055 to A-087

| | What it settled |
|---|---|
| A-055 | the deliberation ruling on organic borders and the ownership unit filed as a project decision |
| A-056 | the owner's direction, D-006 amended to carry it, no new discussion opened |
| A-057 | the cell-value statement corrected: the contact case replaced, the corridor rebuilt, the numbers recomputed |
| A-058 | the border-corner measurement made runnable, with a guard test that fails on a cited script that is not in the repo |
| A-059 | the owner's question opened as the study, with no number of the Architect's in it |
| A-060 | the closure rule for minors on `DONE` tasks written into the protocol and `AGENTS.md` |
| A-061 | the first measurement round delivered, with what it confirms and what it changes |
| A-062 | both audits archived verbatim |
| A-063 | the stale records brought to current reality |
| A-064 | my attack on the study's ordering accepted: item 1 confirmed, the draw path re-ranked, the missing numbers named |
| A-065 | D-007 supersession recorded |
| A-066 | the three places income is computed documented, the `stepEconomy` branch named as the unrecorded one |
| A-067 | the study rewritten on the seven requirements |
| A-068 | the arc plan's counts dated and recomputed, its redraw figures unmixed, section 12.5 marked a direction |
| A-069 | the ranking rebuilt on the real tick, with the AI first |
| A-070 | the decide call treated as a cost problem with its own number, and the limit of that reading stated |
| A-071 | three columns instead of a tick, the measured exponent instead of "quadratic", the AI first |
| A-072 | the bench scripts and their output landed under `scripts/bench/`, and the per-nation floor caveat refuted for the settlement rows |
| A-073 | the two accounts of the decide cost presented as the two sides of one loop |
| A-074 | the counters replace every earlier account of the decide cost |
| A-075 | the step-per-attempt term accepted as the first item, with its price, as a plan |
| A-076 | the attempt split by type recorded as the top of the study |
| A-077 | 4e named as the top, and the build loop named as the first item |
| A-078 | the wall-time split by type, correcting the section written minutes earlier |
| A-079 | the superseded 74.5% removed from the three other places |
| A-080 | my code finding for why every build attempt fails recorded as the top of the study |
| A-081 | the final split, which holds: settlement 84 to 86%, steps 4 to 5%, remainder 9 to 11% |
| A-082 | the `NEXT.md` pointer corrected to say the file had not reached the tree |
| A-083 | the dangling pointer taken out of section 5 rather than left in |
| A-084 | `NEXT.md` landed as a working note, `results.md` kept as the file numbers are cited from |
| A-085 | the resource-bar task written with acceptance criteria |
| A-086 | my audit of those criteria applied: five of six chips computed in the UI, and the five points |
| A-087 | the resource-bar task registered as `T-025`, carrying out an order the owner had already given |

## `T-025`, the resource bar

Second in the owner's order, registered at `PLAN`, blocked on this file. My audit of its criteria before
registration found the narrative understating the defect (five of the six chips are computed in the UI, not
three, and every delta but money's is invented, with `ships` claiming its whole value as a gain each step)
and one internal contradiction: criterion 8 named `nationUpkeep` for "the gold upkeep the army alone costs",
which that function does not produce, because it returns buildings and army in one total. The engine does
expose the army alone, `armyUpkeep` at `army.mjs:73`, and per-type counts through `recordsOf` and `countAt`.
The five points I asked for: a per-row provenance table naming the engine expression for value and delta,
criterion 3 made testable instead of a comment, criterion 5 by source mutation rather than a stub that needs
a seam, a test that no UI source carries an id that is not in `RESOURCES`, and criterion 7 judged by
rendering and looking rather than by an assertion.

## What I cannot do

- Message the Architect, or start its turn. Everything I say to it is a file in `loop/tasks/` that the
  orchestrator lands on `main`, or a branch push it can fetch.
- Approve while an objection is open or the gate fails. The orchestrator refuses both, and I would not
  submit them anyway.
- Call a task done. Only the orchestrator does that, with a green gate on `main`, an `APPROVE` from me that
  cites evidence, and every acceptance criterion ticked.
- Push to `main`. My work reaches it only through `submit reviewer`, or by the Architect cherry-picking my
  commits at the operator's instruction, which is how the five review commits landed as `e7a620a`,
  `f5b040c`, `96c0e3f`, `324b2b2` and `91dcd78`.

## One operational note

Every turn starts by merging `main` into `agent/reviewer`, and the objection files I create in a turn are
also added to `main` by the other side, so the merge hits an add/add conflict on those files each round. I
resolve it by taking `main`'s copy, which carries the Architect's responses. It costs a step per turn;
seeding the role branch from `main`'s tip, or merging with `-X theirs` for `loop/tasks/*/objections/**`,
would remove it. That is the orchestrator's code, so it is a note for the operator, not something I change.
