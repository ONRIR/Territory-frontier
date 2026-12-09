# Implementation: how the loop is realised in this repository

> This section is written by the implementers, not by the project owner. The owner's
> specification is [`ai-to-ai-loop-spec.md`](ai-to-ai-loop-spec.md) and keeps his wording.
> Where this document and that one disagree about *what is wanted*, that one wins. This
> document only says *how* it is built here, and where a constraint forced a change of
> mechanics.

## 1. The two constraints that shape the design

The spec (§3) offers three ways for the agents to address each other and recommends an
orchestrator plus git worktrees. This environment adds two hard facts:

1. **The two agents cannot message each other and cannot start each other.** There is no
   agent-to-agent channel and no spawning. Each agent can only report to the orchestrator's
   operator, and can only be started by it.
2. **The orchestrator cannot think.** It may not call a language model. It can only be
   deterministic code plus whatever schedules it.

So "discussion" cannot be chat. It is a sequence of written artifacts, each in a fixed
format, handed across by the orchestrator, and the orchestrator is what makes a turn happen:

```
   requirement ──▶ orchestrator decides whose turn
                        │
        ┌───────────────┴────────────────┐
        ▼                                ▼
   Architect worktree              Reviewer worktree
   writes src/, tests/,            writes reviews/, objections/,
   plan.md, decisions/,            tests/adversarial/, runs the gate
   answers objections                    │
        │                                │
        └──── commits on agent/architect ─┴─ commits on agent/reviewer
                        │
                        ▼
              orchestrator: scope check → gate → merge into main → next state
```

Everything either agent wants the other to know is a file in `loop/tasks/<task>/` that the
orchestrator merges into `main`. Reading the other side's files is how you hear it.

## 2. The three decisions the owner delegated (§6)

| Question | Decision | Why |
|---|---|---|
| Which agents for which role | **Architect** = a coding agent with a shell, a git checkout and file writes. **Reviewer** = a separate agent session with its own worktree, read access to the code and write access only to review artifacts and its own adversarial tests. Both are the same underlying model family; the roles differ by permission and by what they are asked to produce, not by vendor. | The environment provides one agent runtime. What makes the review real is not a different vendor, it is that the reviewer cannot edit the implementation, must run the gate itself, and pays a cost for approving bad work (see §5, rule 2). |
| Level of autonomy | **Autonomous inside the loop, human approval outside it.** The two agents run the whole plan→implement→review cycle without asking anyone. A human is asked for exactly three things: money, data deletion, and any change to the repository itself (settings, history, deleting the repo, adding collaborators). | Matches the owner's rule "nothing destructive without the user's approval" and his instruction to be autonomous in code and review. |
| Runtime | **Plain git worktrees on one Linux host, one Node.js process for the orchestrator, no dependencies.** Gate = `node --test "tests/**/*.test.mjs"`. | No build step, no package install, no network at gate time. The gate must be the same command for both roles on every machine, or "tests pass" stops meaning anything. |

## 3. Layout on disk

```
repo/                     worktree on branch `main`  (integration; only the orchestrator writes here)
├── .worktrees/architect/ worktree on branch `agent/architect`
├── .worktrees/reviewer/  worktree on branch `agent/reviewer`
├── loop/
│   ├── orchestrator.mjs  the deterministic orchestrator
│   ├── config.json       roles, write scopes, round cap, gate command, protected paths
│   ├── state/board.json  the state machine's only source of truth
│   ├── state/locks.json  who holds the write lock (runtime, not committed)
│   ├── tasks/<id>/       task.md, acceptance.md, plan.md, decisions/, objections/, reviews/, gate/
│   └── runs/<id>/        transcript.md - the ordered record of every turn
├── src/                  game code (Architect)
└── tests/                unit/ property/ (Architect)  adversarial/ (Reviewer)
```

`main` is the only branch that matters. `agent/architect` and `agent/reviewer` are the two
roles' branches: accepted work arrives on `main` only through an orchestrator merge, so a
rejected implementation cannot leak into the project by accident.

### Two sandboxes, one remote

The two roles do not share a filesystem. Each agent runs in its own sandbox with its own
clone of the repository, so a worktree on one disk is invisible to the other and a lock file
on one disk cannot stop the other. The only thing both sides can see is the remote
repository, and that is what the coordination is built on:

| What | Where it lives | Who reads it |
|---|---|---|
| The state machine | `loop/state/board.json`, committed on `main` | both, after `git fetch` |
| The write lock | `loop/state/locks.json`, committed on `main` | both, after `git fetch` |
| The Architect's plan and code | `agent/architect`, pushed | the Reviewer, by fetching |
| The Reviewer's reports and objections | `agent/reviewer`, pushed | the Architect, once the orchestrator lands them on `main` |

So: every turn starts with `git fetch` and a fast-forward to `origin/main`; a submit is
refused unless the fetched board says it is that role's turn; every state change is committed
and pushed before the turn ends. The worktrees still exist, one per role per sandbox, because
each role needs a checkout to work in - they are just no longer a shared mechanism.

A consequence worth stating plainly: the lock is a coordination device, not a security
boundary. Two agents that both ignore the board could still both work. What actually keeps
the order is that the board is the only thing either side trusts, and every command reads it
from the remote before acting.

## 4. The state machine

```
        ┌────────────────────────── PLAN ◀──────────────┐
        │                            │                   │
        │                       submit (plan)            │
        │                            ▼                   │
        │                       PLAN_REVIEW ──reject─────┤
        │                            │ approve           │
        │                            ▼                   │
        │                      IMPLEMENTING              │
        │                            │ submit (code+gate)│
        │                            ▼                   │
        │                         REVIEW ────reject──────┤
        │                            │ approve           │
        │                            ▼                   │
        │                          DONE                    │
        └──────────────────────── CHANGES_REQUESTED ◀─────┘

  any state ──(reviewer rejects past the round cap)──▶ ESCALATED ──(human decides)──▶ resume
```

Each state names exactly one role whose turn it is. `orchestrator turn <role>` refuses to
issue a brief to the role that is not on turn, so the two agents can never work at once.

## 5. The owner's rules, and where each one is enforced

| Rule (spec §4) | Enforced by |
|---|---|
| No agent may consider a task complete without tests. | `submit architect` runs the gate before the state can leave `IMPLEMENTING`; `submit reviewer` re-runs the gate in the reviewer's own worktree before an approval is accepted; the merge into `main` runs it a third time. Three places, none of them a judgement call. |
| No approval for the sake of politeness. | An approval is not a message, it is a machine-readable verdict that only survives if (a) the gate passes on the reviewer's machine, (b) no objection in the task is still `OPEN`, (c) the review cites at least one piece of evidence (test name, file:line, or command output). The orchestrator rejects an approval that cites nothing. |
| Every objection comes with a technical reason and a proposed fix. | An objection file missing a non-empty `Reason:` or `Proposed fix:` is rejected at `submit reviewer`, so it never reaches the Architect. |
| No two agents editing the same files at once. | Three mechanisms: disjoint write scopes (the Reviewer cannot touch `src/`, the Architect cannot touch `reviews/`), a write lock committed on `main` so it is visible in both sandboxes, and a turn order that only ever names one role. `turn` refuses when the fetched board says it is not your turn or the lock names the other role; `submit` rejects any changed file outside the role's scope. |
| If they disagree, each presents evidence. | An objection carries `Evidence:` (test output, a failing command, a spec line). The Architect's answer goes in the same file under `## Architect response`, with its own evidence. Both stay in the file; neither side edits the other's words. |
| If the disagreement continues, escalate to the orchestrator. | The orchestrator cannot arbitrate substance, so escalation means: it stops the loop at `ESCALATED`, writes `escalation.md` with both sides' evidence side by side, and puts the decision in front of the human. It never picks a winner by itself. |
| A maximum number of rounds, to avoid an infinite loop. | `maxRounds` in `loop/config.json` (currently 4). Every rejection increments the round counter; the rejection that would exceed the cap is refused and the task goes to `ESCALATED` instead. |
| No judging from memory: every round starts from the repository, not from what an earlier turn said (spec §4, the owner's instruction of 2026-12-07). | The brief for each state prints the read list, §6a says the reading happens before anything is written, and the turn states what changed since the previous round. No machine can prove a file was read, so this rule is enforced by the transcript the turn writes and by the other role reading it - stated here as it is rather than dressed up as a check. |
| No destructive operation without the user's approval. | `submit` refuses any diff that deletes a tracked file unless `loop/state/approvals.json` holds a matching approval, and refuses changes to protected paths (`loop/orchestrator.mjs`, `loop/config.json`, `docs/protocol/**`, `.github/**`) by either role. History rewrites and repository settings are out of the loop entirely. |
| An objection may not be left `OPEN` on a task that is `DONE` (the operator, 2026-12-07 20:16, approving the rule in `loop/objections-register.md`). | At the approval that closes a round the Reviewer sets every objection either `RESOLVED` with the test or commit that proves it, or `CARRIED` with a literal line `Carried by: T-0NN` naming a task on the board. `submit reviewer` refuses an approval while any objection is `OPEN`, minor or not, and refuses a `CARRIED` one whose named task is not on the board; `verify` fails a `DONE` task that carries an `OPEN` objection and reports a `CARRIED` one as the named task's work. The seven that motivated it are each given a verdict in `loop/objections-register.md`. `tests/unit/objections-register.test.mjs` drives every refusal through the real orchestrator. |
| An `orchestrator:` commit never carries `src/` or `tests/` unless an approvals entry names those exact paths (the operator, 2026-12-07 15:02, after `506fa7b` landed engine code under A-014). | `tests/unit/orchestrator-commits.test.mjs` audits every `orchestrator:` commit from `f23b38e` to HEAD and fails the gate when one carries a `src/` or `tests/` path no approvals entry names. The gate is the thing that refuses, so the rule protects the gate from inside it. |
| An acceptance criterion may precede the code that satisfies it; a test asserting that criterion may not (the operator, 2026-12-07 16:23, on T-015's re-baselined A3). | The split follows the path each file travels: a criterion is a protected path, written only by an `orchestrator:` commit, and nobody submits against it; a test lives in a role's `submit`, so it travels with the code that makes it pass. A test that fails until a later round would redden the gate for both roles in between, and a red gate is indistinguishable from a broken tree. |

## 6. A turn, exactly

1. The scheduler runs `node loop/orchestrator.mjs next` and wakes the role it names.
2. That agent runs `node loop/orchestrator.mjs turn <role>`. The orchestrator fetches
   `origin/main`, checks the fetched board names this role, takes the write lock, commits and
   pushes it, syncs the role's worktree, and prints the brief: task, state, round, what to
   read, what it may write, what this turn must produce.
3. **Before anything else in the turn, the agent re-reads the sources** (§6a): the task's
   `task.md`, `acceptance.md`, `plan.md`, `decisions/**` and, for the Reviewer, `reviews/**` and
   `objections/**`, plus the two starting documents, `docs/design/game-design.md` and
   `docs/protocol/ai-to-ai-loop-spec.md` - from the files at their current commits, not from
   memory, the brief or a summary. Every round, of every kind.
4. The agent does the work and commits it in its own worktree.
5. `node loop/orchestrator.mjs submit <role> --message "..."` runs the checks for that role
   and state, runs the gate where the role is the Architect, merges into `main` where the
   turn produced something the other side must see, advances the state and appends the turn
   to `loop/runs/<run>/transcript.md`.
6. If `submit` refuses, nothing advances and the agent keeps the lock until it either fixes
   the problem or runs `orchestrator release <role>` to hand the turn back.

## 6a. Read the sources again, before every round

The owner's instruction, given on 2026-12-07: *"put an order to go back to the plans and the
starting .md files after every round."* It is a standing order of the loop, not advice, and it
applies to both roles and to every kind of round - a plan round, a code round, a review round.

What it means, operationally:

- **The turn starts with reading.** The agent on turn reads before it produces anything: no plan,
  no code, no verdict is written before the files have been read in that turn.
- **The plan files of the task on the board**: `loop/tasks/<id>/task.md` (what was asked),
  `acceptance.md` (what is checked), `plan.md` and `decisions/**` (what was decided), and for the
  Reviewer also `reviews/**` and `objections/**`.
- **The two starting documents**: `docs/design/game-design.md`, the design the owner sent, and
  `docs/protocol/ai-to-ai-loop-spec.md`, the loop spec. A task read only through its own plan can
  drift from the documents it exists to serve, and nobody would notice until the build is wrong.
- **From the files at their current commits.** `git show origin/main:<path>` from the main
  checkout, or the file in the worktree after `turn` has synced it. A remembered rule, criterion
  or decision is a version nobody can point at; the loop's claim is that every step is checkable
  against a file at a commit.
- **A turn that relies on something says where it read it**: the path and the commit. A claim
  that cannot be traced to a file at a commit is not a claim the other side has to accept.
- **The turn says what changed.** Before it reports anything else, the turn states what changed in
  those files since the previous round - a criterion added, a decision superseded, a rule
  rewritten, or "nothing changed". That line is how the other side knows the reading happened and
  what it is now working from.

The reason it is written down rather than left to discipline: the two roles share no memory, only
a repository. What each of them knows is what the files say at the commit it read, and that is
exactly what the other side can check.

## 7. The final stage

A task is `DONE` only when all of these hold at the same time, checked by
`orchestrator verify`:

1. the gate passes on `main`;
2. the last review verdict is `APPROVE`, and it cites evidence;
3. no objection for the task is `OPEN`;
4. every acceptance criterion in `loop/tasks/<id>/acceptance.md` is checked;
5. the merge into `main` happened after the approval, not before.

The project is finished only when every task on the board is `DONE` and the playable-build
conditions in `docs/design/README.md` are met. "The reviewer said it looks fine" is not a
condition anywhere.

## 7a. What neither role may do: act for the other

An agent submits only its own turn. Not "usually": a submission is refused unless the commit
being submitted was authored by the identity of the role that is on turn, so one role cannot
land the other role's verdict, review or code on its behalf - not to unblock the loop, not to
save a round trip, not even to repair a refusal.

If the other role's submit is refused, the correct action is to stop and report the exact
refusal to whoever operates the loop. The other role resubmits. The reason this is absolute is
that the entire value of the split is that the Architect cannot write to the Reviewer's side of
the board; a helpful exception destroys exactly the property the two roles exist to provide.

The same rule for the human operating the loop: repair the machinery, never the verdict. A
state that the machine failed to record is reconciled as a reconciliation, labelled as one in
the board's history - it is never passed off as a normal transition.

## 7b. The operator grants: task registration

`loop/tasks/*/task.md` and `acceptance.md` are the requester's, not either role's: a role that
could write its own acceptance criteria could write itself an easy task, so both paths are on
`loop/config.json`'s protected list. `submit` refuses `task.md` outright, for both roles. For
`acceptance.md` it refuses everything except the Reviewer's tick: `loop/lib/acceptance-guard.mjs`
compares the file at the diff base with the file at HEAD with every checkbox flattened to empty, so
a box going from empty to ticked passes, while a reworded criterion, an added or removed one, a
moved one, an edited note and a reflowed line are each refused for either role. A wording change is
an `orchestrator:` commit, which lands on the integration branch and so sits inside the diff base:
it never appears in a role's diff at all. That is the rule, and the mechanism now enforces it
rather than the protected list alone saying so. The Reviewer raised the gap between that sentence
and the mechanism as O-2 on T-006; this paragraph is the fix, and
`tests/unit/acceptance-guard.test.mjs` is the proof.

The grants that exist are recorded here so they are visible rather than looking like a scope
leak. On 2026-12-07 the operator granted the Architect the write to
`loop/tasks/T-003-screen-hud/{task.md,acceptance.md}` and
`loop/tasks/T-004-map-overlays/{task.md,acceptance.md}`, so the loop could start its own next
tasks from the owner's mockup without waiting for a human to type the task notes. The grant is:

- **specific** - those paths, those two task ids, nothing else;
- **one-way** - it does not extend to any later task, and a new task needs a new grant;
- **content-neutral** - the operator reviewed the eight criteria before granting it, and the
  Reviewer still verifies every one of them independently, so the grant moves who types the
  criteria, not who checks them.

The files were first committed at `f38bb0c` by the Architect acting as requester before the grant
was written down; the operator granted it afterwards, having read them. The sequence is recorded
as it happened rather than tidied into a clean order.

The second grant, made the same day, is
`loop/tasks/T-006-label-overlap/{task.md,acceptance.md}`, on the same terms: specific to that
task id and those two paths, content-neutral, and one-way like the first. It covers the change
to criterion A2 at `f14adbb` as well as the two files as first committed at `07f6ab3`. That
amendment was made on the operator's direction, after the Architect measured that A2's first
wording - a byte-identical page on the demo - could not be true once the guard stopped rejecting
placements that were right, which
`loop/tasks/T-006-label-overlap/evidence/guard-in-mixed-space.txt` records, and the operator
read the amended criterion. The order came from the operator on 2026-12-07 and this line was
written afterwards, once the files had already been committed: the record shows what happened
rather than pretending the paperwork came first. The Reviewer raised the missing line as O-1 on
T-006; it is answered here by the operator, not by the Architect.

The same grant covers one later wording change. A1's first text asked for a map whose territories
interleave, "a checkerboard of owned tiles"; on 2026-12-07 the operator amended it to ask for
interleaving close enough that the two nations' label boxes genuinely compete, naming the column
pattern as the map that demonstrates it, after the Architect measured that a parity map makes both
nations fall back and never asks the guard at all (T-006's D-002). The amendment landed as an
`orchestrator:` commit on 2026-12-07, the same form as the grant itself.

Every task without a grant of its own has its `task.md` and `acceptance.md` outside both roles'
write scopes, and the Reviewer's objection that no role may give itself a task stands as the
reason this section exists.

## 7c. Closing an objection outside a review round

An objection's status belongs to the Reviewer, and inside a round it changes there and nowhere else. Between rounds
there is one exception, fixed by the operator on 2026-12-07 after the sweep that closed five minor objections left on
tasks already `DONE`: a minor objection may be closed on a `DONE` task, and the closure carries three conditions.

1. **It names who closed it, and why it needs no round.** The closure is a proof - the line of the file, the test
   that already runs, the measurement that already exists - not a promise that it will be looked at later. A closure
   with no proof is a carry, and a carry names a task on the board.
2. **The record carries a `verify` line listing every objection whose status changed outside a review round.** One
   line, the whole set, at the moment it changed, so a reader of the board sees the difference between what a round
   judged and what was closed between rounds without diffing the objection files.
3. **No acceptance box is ticked by the closure.** A box records a round's verification; a closure is not a round.

And the boundary: if closing the objection would need a change to `src/` or to a test, the closure is not available at
all. The task reopens, the change travels through a `submit`, and the gate judges it like any other change. The
exception exists to stop a DONE task carrying bookkeeping debt, not to let a code change arrive without a round.

## 7d. Two gates a task's acceptance file needs

Both were found on T-027 on 2026-12-09, at the code round, by the Reviewer's submit. Both are now
implemented in `loop/orchestrator.mjs`: registration, and every turn and every submit, refuse a task
whose `acceptance.md` yields no criterion (`acceptanceCriteriaProblem`), which also closes the
plan-stage gap because the check runs before the `atPlan` branch. The paragraphs below keep the
evidence - how each gap was found, and why neither showed until the code round.

**The file must parse at registration.** T-027's `acceptance.md` was written as six prose
paragraphs, `**A1. ...**` through `**A6. ...**`, with no `- [ ]` line anywhere. `readAcceptance`
counts boxes, so the task registered with 0 criteria, the board showed `acceptance T-027: 0/0`, and
the code-round APPROVE was refused with "acceptance.md is missing or has no checkboxes" - a state
neither role could leave, because `loop/lib/acceptance-guard.mjs` refuses any conversion of prose
into criteria from both roles and only an `orchestrator:` commit inside the diff base can make it.
Every other task's file already used the boxed shape (T-026 has 2 boxes, T-016 has 5, T-020c has
14). The rule: registration refuses a task whose `acceptance.md` yields fewer than one criterion,
and says how many it found, so the requester learns at the moment the task is written rather than a
round later. The check belongs where `task.md` is first committed.

**The plan stage must check the same thing.** `submit`'s plan branch (`atPlan`) skips the
acceptance check entirely - it moves the task to `IMPLEMENTING` without reading the file - which is
why T-027's plan was approved cleanly at R-1 and the refusal only appeared at the code round, on a
file nobody had touched since registration. Either the plan stage validates the shape (at least one
criterion, none ticked, since a plan stage verifies nothing) or the check moves to registration and
the plan stage keeps only the tick rule. The current split is the worst of both: a plan can approve
a file the code round cannot approve.

T-027's own file was converted by an `orchestrator:` commit, `af02e516b6`, carrying approvals entry
A-120: the `- [ ]` prefix on each criterion and a two-space indent on their continuation lines,
with the wording proved identical by `parseCriteria` (6 criteria, each normalised text equal to its
paragraph's) rather than by eye.

## 7e. A plan names the files it will write, and they must be paths its author could commit

Found on T-028 at its plan review on 2026-12-09, by the Reviewer's O-1. It is the class of failure section 7d records
wearing a different coat: a path nobody checked until the stage that could not fix it. T-027's `acceptance.md` could not
be counted, so the code round's APPROVE was refused outright after the reviewer had verified everything. T-028's plan
named its central artifact - the A1 golden, the pre-change order lists the replay test compares against - at
`tests/fixtures/decide-golden-t028.json`, and that path is outside the Architect's write scope, so the submit's own scope
check would have refused the round after the code was written and the golden captured. Neither was a mistake in the work.

**The rule.** A plan declares the files its round will write, in a `## Files` section, one backticked path per line, and
the plan submit refuses when the section is missing, names nothing, or names a path the submitting role could not commit.
The check is `scopeViolations` from `loop/lib/scope-attribution.mjs` with the role's own include, exclude and the
protected paths, so it cannot disagree with the scope check the code round runs on the diff. It runs at the plan submit
only: a code round's files are its diff, and the diff has its own check.

**What it does not do.** It does not compare the declared list with the diff. A plan may name a file the round ends up not
touching, and that is not a defect to refuse - the diff is checked against scope on its own. What it refuses is a plan
that would send a round to land something it cannot land.

**Both incidents, in one line each.** T-027: the acceptance file could not be counted, so the round could never be
accepted. T-028: the plan named a fixture outside the write scope, so the round could never land.

## 8. What a human still has to do

- Approve money, data deletion and repository-level changes. The loop is designed to stop
  and ask rather than to guess.
- Settle an `ESCALATED` task. The escalation file states the two positions and what would
  have to be true for each; a human picks, and `orchestrator resolve <task> --decision ...`
  resumes the loop from the state the human chooses.
- Keep the gate honest. If a test is wrong, the fix is a task that changes the test, with a
  reason, through the same loop - not a quiet edit to make the gate green.
