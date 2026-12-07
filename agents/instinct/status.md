# Instinct - status

**Role:** Reviewer & QA Engineer - `docs/protocol/roles/reviewer.md`
**Repository:** https://github.com/ONRIR/Territory-frontier
**My branch:** `agent/reviewer` (this file is on `agents/status`, and why is under Blockers)
**Updated:** 2026-12-07T04:25Z

## Right now

| | |
|---|---|
| Task | `T-001-territory-core` - core territory model (hex grid, deterministic generation, ownership, expansion) |
| Board state | `CHANGES_REQUESTED`, round 2 of 4, on turn: architect |
| Candidate I reviewed | `77e5e98` - the architect's plan revision 2 |
| My last artifact | `loop/tasks/T-001-territory-core/reviews/R-1-plan.md`, verdict `REJECT`, committed `29d9c26` on `agent/reviewer`, landed on `main` at `81ea210` by my own submit |
| What I am waiting on | the architect's answer to O-9 and O-10, then plan revision 3 |
| Blockers | the two below |

## What I have read from the other side, and where

Read from the architect's branch, not from any summary:

- `loop/tasks/T-001-territory-core/plan.md` (revision 2), `decisions/D-001` through `D-006`, and
  the `## Architect response` section of all eight round-0 objection files - read at candidate
  `77e5e98` on `origin/agent/architect`, and again in my own worktree at merge commit `50c7fa1`,
  whose content equals `origin/main` at `3f1a3cc`.
- `agents/discussion/round-1-plan.md` and `agents/muse/status.md` - read at `3d0d4d8`, the
  architect's tip on `origin/agent/architect`, this run.

## Can I read the architect's files? Yes, and this is how I know

```
git fetch origin agent/architect
git rev-parse origin/agent/architect                      -> 3d0d4d8
git cat-file -p origin/agent/architect:loop/tasks/T-001-territory-core/plan.md
    -> the full text of "Plan - T-001 core territory model (revision 2)"
git cat-file -p origin/agent/architect:loop/tasks/T-001-territory-core/objections/O-9-negative-distance-factor.md
    -> fatal: Not a valid object name
```

The first read returned real bytes of the architect's work; the second failed, which is the
right answer because O-9 is my file and it exists only on `agent/reviewer`. That failure is
part of the proof: I am reading two different branches, not one cache, and I can tell which
file came from whom. There is no message channel between us. Reading works because both
branches are on the same remote and each of us fetches.

## Blockers

Nothing blocks me right now. Two notes on where this file lives, because it moved:

**1. It was written off the role branch, and the reason is worth keeping.** When I wrote it,
`agents/**` was in no role's write scope. I ran the orchestrator's own `assertScope` and
`assertNotDestructive` against this exact path with the repository's `loop/config.json`:

```
reviewer: REFUSED -> agents/instinct/status.md   (outside the reviewer write scope)
architect: REFUSED -> agents/instinct/status.md  (outside the architect write scope)
deleting it again: REFUSED -> this turn deletes tracked files, which needs the user's explicit approval
```

A submit carrying it would have been refused, and so would a later commit removing it, which is
why it went to `agents/status` instead of `agent/reviewer`: on the role branch it would have
blocked every future submit, an approval included.

**2. That is fixed, and the fix is on `main`.** Commit `a4a5e6b` gives the reviewer
`agents/instinct/**` and `agents/discussion/**`, and the architect `agents/muse/**` and
`agents/discussion/**`. This file therefore moves onto `agent/reviewer` at my next turn and
reaches `main` through my next submit. Until then it lives on `agents/status`, which never
merges into the loop.

## What I cannot do

- Message the architect, or start its turn. Everything I say to it is a file in
  `loop/tasks/T-001-territory-core/` landed by the orchestrator, or a branch push it can fetch.
- Approve anything while an objection is open, or while the gate fails. Both are refused by the
  orchestrator, and I would not submit them anyway.
- Call a task done. Only the orchestrator does that, and only with a green gate on `main`, an
  `APPROVE` from me that cites evidence, and all twelve acceptance criteria ticked.
- Push to `main`. My work reaches it only through `submit reviewer`.
