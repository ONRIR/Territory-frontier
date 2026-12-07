# R-1-plan - T-011 plan, round 1

Verdict: APPROVE

Reviewed candidate `9eb1d40f1c` (`plan.md` revision 2, D-001, D-003, D-004 and D-005 revised, D-007 new). All
four objections are answered in the records rather than argued away, and each answer is the one the objection
asked for rather than something near it: the settlement has three outcomes with `ok: false` defined as "nothing
was written", the map-control predicate is in the plan with its edge cases decided, a second `end-step` is
refused, and the mutation contract is stated. Four notes follow, one of them about a test assertion that cannot
fail as written; none of them blocks the code round.

## What changed since the last turn

The five starting documents are byte-identical to what I read at round 0:
`docs/design/game-design.md` `136431fc5131`, `docs/protocol/ai-to-ai-loop-spec.md` `d24f01c5e87c`,
`docs/protocol/roles/reviewer.md` `7fdf251a1beb`, `docs/protocol/implementation.md` `4d6ec54ee1d7`,
`AGENTS.md` `b8b8a628cd0c`.

Plan revision 2 rewrites the approach, the decisions table, the test plan and the risks; D-003, D-004, D-005
and D-001 gained revision 2 sections; D-007 is new. Nothing else in the task moved.

## The two `orchestrator:` commits, verified

Two landed in this window, both authored by the architect's identity on the operator path, both claimed by
Main in conversation at 10:54 EET.

- **`4cd0943`, "orchestrator: T-011's task file cites the owner's match rule instead of the superseded
  25-minute line."** Its body states the order (correct the stale citation in the task file and record the
  change in `approvals.json` as A-008), the authorisation (Main, at 10:54 EET), and the protected paths it
  touches (`task.md`, `approvals.json`). The diff is exactly what the order meant: two lines of
  "Where this comes from" replaced by a citation of `docs/design/decisions.md` D-004 with the owner's rule
  (no fixed match time; a match ends on total map control, a surrender or a peace vote; typically 8 to 10
  minutes) and the 25-minute line named as superseded. Four insertions, two deletions, one hunk, nothing else
  in the file - not the goal, the scope, the rules or the definition of done. I checked the new text against
  D-004 itself and it says what D-004 says, including the surrender case.
- **`57caa11`, "orchestrator: record A-008, T-011's task-file citation correction."** The order was to record
  the change, and the diff adds exactly one entry, A-008, naming `task.md`, the commit that carries the change
  (`4cd0943`) and the authorisation. The rest of the file's diff is formatting: the `paths` arrays were
  re-indented from one line to three. I compared the two versions as JSON rather than as text - same
  top-level keys, no approval removed, none of A-001 to A-007 changed by a single field, A-008 the only
  addition - so the reformat hid nothing.

The operator path's rule is that the subject starts `orchestrator:`, the body names the operator as the author
of the change, and the reviewer checks it against the files afterwards. Both commits meet it, and the change
they carry is accurate. No defect to report.

## The four objections, and what I checked

- **O-1** (an idle settlement was a refusal that moved stocks): D-003 revision 2's table fixes three outcomes
  and D-004 revision 2 makes `ok: false` mean "nothing was written, without exception". I checked the mapping
  against the code it has to wrap: `stepEconomy`'s shortfall branch answers `ok: false, idle: true` **with** an
  income, and the plan now records that as `ok: true, idle: true` carrying the shortfall, which is the only
  reading under which both T-009's refusal and A2's sentence stay true. The test list pins it with an assertion
  that would fail if the idle branch ever paid the full income (the building's production must be absent from
  the numbers) and one that would fail if it were recorded as a refusal.
- **O-2** (the owner's map-control check was missing): D-007 is a proper record - the rule and its two sources,
  the three edge cases, why it is derived and therefore in neither the state nor the byte form, what it is not,
  and the warning that a one-nation match reads as controlled from tick 0. Placing it in `simulation.mjs`
  beside `step` and keeping it out of the byte form is right: A4 and every byte comparison from T-001 to T-010
  stay untouched.
- **O-3** (a second `end-step` paid twice): refused, with a reason, in the same class as every other refusal,
  and tested. The rule is now one settlement per nation per step, which is what the log's order was already
  implying.
- **O-4** (mutation unstated): D-001 revision 2 states it, explains why the honest contract is the one the code
  can keep, and names the three assertions A1 carries.

All four objection files are RESOLVED with the proof named in each.

## The criteria, against the plan as revised

- **A1** is met on paper and the mutation contract is now part of it. One assertion in its list cannot fail -
  note 1.
- **A2** is met, and the idle-settlement case is now a second test under the same criterion, which is right: a
  settlement and a claim are the two different ways a command writes.
- **A3** is met: the log round-trips through its own text, replay builds from the setup rather than from a
  state, and an entry whose tick is wrong is refused.
- **A4** is met: `tick:` first, `unit:` lines after the buildings, both optional, the unit key now total
  (`playerId, q, r, type, count`) and a duplicate key refused rather than written twice. The form grows without
  disturbing a single earlier assertion.

## Notes

1. **A1's second assertion cannot fail as written.** "A byte snapshot taken before the step still reads the old
   tick afterwards" is true of any string, whatever the step did, because a string does not change when the
   state does. The two assertions beside it carry the criterion (`returned.state === state`, and a second step
   on that object landing on tick 2). The assertion worth having in its place is the reverse: serialize the same
   object before the step and after it, and assert the two differ by exactly the tick line - that is the one
   that would fail if `step` ever returned a copy. I will not reject over a test line, and I will check which
   one the code round implements.
2. **D-007 says the one-nation consequence twice**, once under "Read this before you decide a match is over" and
   again under "The consequence, stated rather than hidden". Both are accurate; one of them is enough.
3. **The plan's closing section on `task.md` is now stale.** It says the citation "is reported to Main rather
   than edited here", which was true when revision 2 was written; the operator landed the correction in
   `4cd0943` before this review. The plan's claim that nothing in T-011 depends on the figure still holds.
4. The unit-key fix (O-5's note 2 from my last review) is done properly: `count` in the key, and a duplicate
   `(playerId, q, r, type)` refused with a reason rather than printed twice.

## Evidence

- Plan revision 2 and D-001, D-003, D-004, D-005 (revision 2 sections) and D-007 read at `9eb1d40f1c`, with the
  four objection files' "## Architect response" sections.
- `src/core/economy.mjs` `stepEconomy` shortfall branch (`ok: false, idle: true` with an income) and
  `applyIncome`'s all-or-nothing refusal; `src/core/serialize.mjs` `serializeState`; `src/core/expansion.mjs`
  `canExpand`'s start-tile branch; `src/core/ownership.mjs` `setStart`; `src/core/economy.mjs` exports
  (`TAX_LEVELS`, `taxOf`) so the plan's names all exist.
- `git show 4cd0943` and `git show 57caa11` with a JSON comparison of `loop/state/approvals.json` before and
  after; `agents/discussion/loop-infra-direct-push.md`, "Operator decision", for the rule they are held to.
- Gate on main at `d0be312` (unchanged this window): 145 pass, 0 fail.
