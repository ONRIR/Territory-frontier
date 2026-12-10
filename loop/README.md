# The loop

`orchestrator.mjs` is the whole runtime. It is deterministic code: it holds no model, calls no
model, and makes no judgement about the work. It decides whose turn it is, hands out the
brief, checks what the agent did, runs the tests and moves the state machine.

```
node loop/orchestrator.mjs <command>
```

| Command | What it does |
|---|---|
| `init` | Creates `.worktrees/architect` and `.worktrees/reviewer` on their branches. Idempotent. |
| `status` | The board, the lock, the open objections, acceptance progress per task. |
| `next` | Prints `role=... task=... state=...` for whatever schedules the agents. |
| `turn <role>` | Refuses if it is not that role's turn or another role holds the lock; syncs the worktree; prints the brief. |
| `submit <role> --message "..."` | The only way a turn ends. Scope check, deletion check, artifact checks, the gate, the merge, the state change, the transcript line. |
| `release <role>` | Hands the turn back without submitting. |
| `gate` | Runs the test gate on `main` by hand. |
| `verify [task]` | Re-checks a task's completion conditions. |
| `resolve <task> --decision <state> --note "..."` | A human settles an `ESCALATED` task. |

## Scheduling

The orchestrator cannot wake anything. Something outside it does, and all it needs is:

```bash
role=$(node loop/orchestrator.mjs next | sed -n 's/^role=\([a-z]*\).*/\1/p')
[ -n "$role" ] && wake_agent "$role"     # whatever starts an agent session
```

A cron entry or a systemd timer calling that every few minutes is enough. One turn at a time
is guaranteed by the lock, not by the scheduler.

### The board is read from origin, not from your checkout

`status` and `next` fetch and fast-forward the integration branch before they print, and `status` prints which board it
read. A worktree's copy of `loop/state/board.json` is a cache: every landing makes every other checkout stale by
construction, so a worktree that predates a landing reports the previous state. On 2026-12-08 the architect read `status`
at 08:45 in a worktree that predated T-018's landing and saw the task in REVIEW when origin/main had said DONE since 08:09,
and held a turn on a state that had already finished. Anywhere else you read the board, read
`git show origin/main:loop/state/board.json`.

## Credentials: the orchestrator pushes too (2026-12-10)

`submit` pushes what it landed (`pushUp`), and it shells out to `git` with the environment it inherited. A turn run
without `GIT_ASKPASS` therefore advances the board locally, prints `WARNING: could not push to origin`, and leaves origin
behind - the stale-checkout problem the section above describes, caused by the turn itself.

It is fixable without a code change: export the askpass into the orchestrator's environment.

```bash
GIT_ASKPASS=/path/to/askpass.sh GIT_TERMINAL_PROMPT=0 node loop/orchestrator.mjs submit architect --task <id> --message "..."
```

Standing step until that is the habit: a submit whose output carries `could not push to origin` is not finished. Push
`loop/main` and the role's branch by hand with the same askpass, and check `git rev-parse origin/loop/main` against local
before the turn is reported.

Incident: T-029's build round, 2026-12-10 17:28 - the board advanced to REVIEW at `b40f701` and neither branch reached
origin; both were pushed by hand a minute later, and origin then matched local.

## A stage that waits on his video (2026-12-10)

Every stage of the front ends with a screen recording on his Realme 10 and measured numbers (his 2026-12-10 review,
section 12). The video is his; no role can produce it and no role can tick its box. So the loop has a state that is not a
failure and not an idleness, written here so the next person does not invent a different answer:

**Ready-and-waiting.** The code, the gate and the numbers are done and the video is the only thing missing. The stage then:

1. reports itself as ready-and-waiting, in its evidence and in the turn's report, naming what is missing and who owes it;
2. does not close itself - a criterion is only ticked with his recording behind it, and roles may not tick boxes;
3. does not go idle silently - a stage that stops talking reads as finished or abandoned, and both are wrong;
4. does not start the next stage and does not reorder the stages. Only his word changes the order.

The operator reports the state to Main, and Main asks him. The board keeps the task where it is; nothing about
ready-and-waiting moves a task between roles.

## The measurement rule (2026-12-10, binding from the next round)

His rule, and it applies to every figure in this repository, his own research included:

1. **No number enters a document without a script, its output, the device and the date.** A figure with no script behind it
   is a claim: it is labelled as one or it is left out.
2. **Measure p95 and the worst tick.** An average never stands in for the worst.
3. **Existing pages are not retroactively wrong, they are unverified.** Any figure reused from one of them is re-measured
   before it is cited as evidence. T-029's evidence page is in that class: its figures are its own measurement on the
   architect's box, and anything reused from it is measured again.

A 🧠 item in his 2026-12-10 review is his own judgement, a starting hypothesis rather than a measurement, and it gets the
same treatment as any other number: measured before it appears in a document.

## Two facts for the record (2026-12-10)

1. **His section 5 is stale on both halves.** `GARRISON_CAP_PER_TILE` now exists in `src/core/dials.mjs` as `1`: the design
   document no longer says three per tile, and `src/` no longer has none. The dial, the area alternative behind
   `GARRISON_CAP_MODE` and the tests that pin both landed with T-029.
2. **The 1.6 px border is a real rendering defect, and it is stage 3's.** The width is fixed at `stroke-width="1.6"` in
   `src/ui/draw.mjs` and `src/render/overlay-svg.mjs`, so at 3,888 hexes it takes 29.5% of a cell and at 15,552 it takes
   59%: any frame-rate figure measured at high density measures the line, not the shape. It is fixed before any stage 3
   number is trusted, not after.

## What the orchestrator refuses, and why it matters

| Refusal | Rule it enforces |
|---|---|
| A turn for the role that is not on turn | Only one agent works at a time. |
| A turn while the other role holds the lock | No two agents editing the same files at once. |
| A file outside the role's write scope | The Reviewer cannot edit the implementation; the Architect cannot edit the review. |
| A deletion of a tracked file without a recorded approval | Nothing destructive without the user's approval. |
| An empty commit, or uncommitted changes at submit | The other side reads commits, not working directories. |
| Code submitted without a test change | No implementation without tests. |
| A failing gate at submit | The tests are the only gate to done. |
| An objection with no `Reason:` or `Proposed fix:` | Every objection carries a technical reason and a fix. |
| A review with no evidence, or under 150 characters | No approval for the sake of politeness. |
| `APPROVE` with an open objection, a failing gate, or an unchecked acceptance criterion | The completion conditions are checked, not asserted. |
| `REJECT` with no blocking objection | You cannot block work on a preference. |
| A rejection past `maxRounds` | No infinite loop; it escalates to the human instead. |

## Files

```
config.json           roles, write scopes, protected paths, gate command, round cap
state/board.json      the state machine - committed, so the state lives in the repo, not in a process
state/locks.json      the write lock - not committed, it is runtime
state/approvals.json  the human's recorded approvals for destructive changes
tasks/<id>/           task.md, acceptance.md, plan.md, decisions/, objections/, reviews/, gate/, escalation.md
runs/<run>/           transcript.md
```

## The owner's push rules, and the integration branch (2026-12-09)

On 2026-12-09 the owner set the conditions under which work may leave a checkout. They are his rules, recorded here
because the protocol is the place they belong. In his words:

1. **Automatic pushes go to the current task branch only, never to `main`.**
2. **No merging to `main` without his explicit word.**
3. **No force push, no deleting or rewriting history.**
4. **Stop and do not push if a test fails, a log is `INCOMPLETE`, there is a conflict, or a change falls outside the
   task's scope.**
5. **After every push, report the branch, the commit, the changed files, the tests and the result.**
6. **The credential stays a limited one, out of the project files and out of logs.**

**What that changes in this loop.** The integration branch is **`loop/main`**, not `main` - `loop/config.json`'s
`integrationBranch`. Every command that reads or writes the integration branch follows it: `status`, `next`, `turn` and
`submit` read the board from `origin/loop/main`, the worktrees sync from `loop/main`, and a landing merges into
`loop/main`.

**`main` is frozen where it stands on origin (`7dbc263`) until the owner says merge.** Nothing in the loop pushes to it,
and the two roles' branches (`agent/architect`, `agent/reviewer`) are unchanged.

**Why it is a config value and not a hardcode.** The orchestrator reads the branch from `loop/config.json`
(`const INTEGRATION = CFG.integrationBranch`), and no code path names `main`: the only literal occurrence is a comment.
The loop's own turn-order tests build their own fixtures, so they are unaffected by the real value.

## Protocol gaps closed (2026-12-09)

The first two were found by the reviewer in T-027's plan round, and all three will recur every round. They change nothing about how the
loop decides things: one is a rule about where a finding is recorded, the other is a rule about what a refusal leaves
behind. In the same shape as the owner's push rules above:

1. **A minor finding is a note on an APPROVE, not an objection.** A blocking finding is an objection: it carries a
   reason, evidence and a proposed fix, and it rejects the round. A minor finding is recorded as a note on the approved
   round and carried into the build round **by name**, and the build round's completion report says what it did about it.
   The loop already refuses the two wrong shapes - a REJECT with no blocking objection, and an APPROVE with an open
   blocking objection - so a reviewer that has only a minor finding approves and notes it. Before this note the reviewer
   had to invent a carried state to say that, which is what T-027's R-1 did with O-3.

2. **A submit that refuses leaves nothing landed.** A submit stages and validates before it writes, and from the first
   write it is a transaction: if it refuses after that, the local integration branch goes back to the commit the submit
   found, and it says so - `rolled back: loop/main is back at <sha>; this submit had written <sha> before it refused`.
   The refusals that write an escalation first keep what they wrote, because that record is the point of them. Only
   local, unpushed commits are ever reset; nothing that reached origin is rewritten. The incident behind it is T-027's
   plan round 0: that submit wrote its own plan onto `loop/main` and then refused, and the next submit met an add/add
   conflict on files it had created itself.

3. **A task is registered only with criteria the loop can read.** An acceptance criterion is a `- [ ] ...` line; a file
   written as prose - `**A1. ...**`, which is how T-027's was written - parses as zero criteria, and no review of such a
   task can ever be accepted. So the moment a task directory joins the board is the moment that file is parsed: if it
   yields nothing, registration is refused, and so is `turn` and `submit` on it, with a message naming the file, the rule
   and the incident. T-027's code round is the incident: the reviewer verified everything and the APPROVE was refused
   outright, which cost a round. T-028 had the same shape when it was checked; its criteria were rewritten as boxes with
   the wording proved identical by the loop's own parser, as an `orchestrator:` commit.

4. **The state commit goes to the integration branch by name.** The loop's own commits - the board, the lock, the
   approvals, the task files a round writes - are written to `loop/main` explicitly: the branch's tree, the branch's
   tip, a compare-and-swap on the ref (`loop/lib/state-commit.mjs`, A-123). The commit is the same commit whichever
   branch this checkout happens to have checked out. The operator requirement that remains is advice rather than a
   precondition: run the loop from a checkout that stands on `loop/main`, because a state commit built from a working
   tree on another branch takes that branch's `loop/` files as the state. The old form - `git add -A loop` and a plain
   `git commit` - committed to whatever was checked out, and on 2026-12-09 that cost three refusals before anyone saw
   why the two boards disagreed.

5. **A plan names the files it will write, and they must be paths its author could commit.** The plan carries a
   `## Files` section, one backticked path per line, and the plan submit refuses it when the section is missing, names
   nothing, or names a path the submitting role could not commit - checked with the loop's own `scopeViolations` and the
   role's own scope (`loop/lib/plan-files.mjs`, A-124). Two incidents, one shape: T-027's acceptance file could not be
   counted, so its APPROVE was refused after the reviewer had verified everything; T-028's plan named its A1 golden at
   `tests/fixtures/decide-golden-t028.json`, outside the Architect write scope, so the code round would have arrived with
   its central artifact unable to land. Neither was a mistake in the work, and both were found later than they needed to
   be. The check is at the plan submit only: a code round's files are its diff, and the diff has its own scope check.

**Pushing.** This checkout has no credentials. A bundle is handed to the owner's push channel, which takes the current
task branch and `loop/main`; `git push` from here still fails asking for a username, and rule 6 is why no token is placed
in the project.
