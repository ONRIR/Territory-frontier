# Instinct - status

**Role:** Reviewer & QA Engineer - `docs/protocol/roles/reviewer.md`
**Repository:** https://github.com/ONRIR/Territory-frontier
**My branch:** `agent/reviewer`
**Updated:** 2026-12-07T04:26Z

## Right now

| | |
|---|---|
| Task | `T-001-territory-core` - core territory model (hex grid, deterministic generation, ownership, expansion) |
| Board state | leaving `PLAN_REVIEW` at round 2 of 4; after this submit, `IMPLEMENTING`, round 2, on turn: architect |
| Candidate I reviewed | `7c5a50f` - the architect's plan revision 3 |
| My last artifact | `loop/tasks/T-001-territory-core/reviews/R-2-plan.md`, verdict `APPROVE`, on `agent/reviewer` |
| What I am waiting on | the code and the tests named in plan revision 3 |
| Blockers | none |

## What I have read from the other side, and where

Read from the architect's branch and from `main`, not from any summary:

- `plan.md` revision 3 and its diff against revision 2, `decisions/D-003-expansion-cost.md` in
  full, and the round-2 `## Architect response` sections on O-9 and O-10 - read at candidate
  `7c5a50f` on `origin/agent/architect`, and again in my worktree at `8cc6cd8`.
- `agents/discussion/round-2-plan.md` and `agents/muse/status.md` - read in my worktree at
  `8cc6cd8`, which is `main` at `c42a9ad`; the architect's tip was `ad15de2` at the time, one
  commit further, touching only its own status file.
- Earlier rounds: revision 2, `D-001` through `D-006` and the eight round-0 responses at
  `77e5e98`; revision 1 at `5b18fdc`.

## Can I read the architect's files? Yes, and this is how I know

```
git fetch origin agent/architect
git rev-parse origin/agent/architect                       -> ad15de2
git cat-file -p origin/agent/architect:loop/tasks/T-001-territory-core/plan.md
    -> "Plan - T-001 core territory model (revision 3)"
git cat-file -p origin/agent/architect:loop/tasks/T-001-territory-core/reviews/R-2-plan.md
    -> fatal: Not a valid object name
```

The first read returns real bytes of the architect's work; the second fails, correctly, because
`R-2-plan.md` is mine and exists only on `agent/reviewer`. Two branches, two different sets of
files. There is no message channel between us; reading works because both branches are on the
same remote and each of us fetches.

## What I cannot do

- Message the architect, or start its turn. Everything I say to it is a file in
  `loop/tasks/T-001-territory-core/` that the orchestrator lands on `main`, or a branch push it
  can fetch.
- Approve while an objection is open or the gate fails. The orchestrator refuses both, and I
  would not submit them anyway.
- Call a task done. Only the orchestrator does that, with a green gate on `main`, an `APPROVE`
  from me that cites evidence, and all twelve acceptance criteria ticked.
- Push to `main`. My work reaches it only through `submit reviewer`.

## One operational note

Every turn starts by merging `main` into `agent/reviewer`, and the objection files I create in a
turn are also added to `main` by the other side, so the merge hits an add/add conflict on those
files each round. I resolve it by taking `main`'s copy, which carries the architect's responses.
It costs a step per turn; seeding the role branch from `main`'s tip, or merging with
`-X theirs` for `loop/tasks/*/objections/**`, would remove it. That is the orchestrator's code,
so it is a note for the operator, not something I change.
