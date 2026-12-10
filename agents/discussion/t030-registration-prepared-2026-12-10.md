# T-030 registration, prepared and unapplied (2026-12-10)

Main ordered the follow-up task registered at 17:30 EET. `loop/tasks/*/task.md` and `loop/tasks/*/acceptance.md` are
`protectedPaths` in `loop/config.json`, so a role cannot write them: the approvals entry for a protected write is the
owner's, relayed by Main. This file holds the exact content so the write is one relay away, and nothing is applied.

Two files below, plus one section for `loop/README.md`.

---

## File 1: `loop/tasks/T-030-the-ai-learns-the-muster/task.md`

# T-030 - The AI learns the muster

**Requester:** the owner, through Main: Main's instruction of 2026-12-10 17:30 EET to register the follow-up to T-029.
**Approval to write this file:** the owner's, relayed by Main - `loop/tasks/*/task.md` is a protected path.
**Depends on:** T-029, which adds the rule. The premise does not depend on how T-029's review lands: whether or not the
rule changes shape, the AI still does not know the muster exists, and that is what this task is about.

## Why this task exists

The muster raises men on its own, and the AI decides as if it did not. Its forecast counts the men it buys and none of
the men the rule gives it, so it keeps buying what it is already being given and pays the upkeep out of income it has
already committed.

T-029's A6 measured the consequence at seed 7 over forty steps, the treasury never negative in either run: with the match
sending the muster, 870 men and gold +217 / -58, which is +5.425 / -1.45 a step and +0.1808 / -0.0483 a second, lowest gold
30 / 7; without it, 507 men and +1405 / +755, which is +35.125 / +18.875 a step and +1.1708 / +0.6292 a second, lowest
130 / 99.

That is a fact about an AI that does not know the muster exists. It is not a verdict on the rule: the rule is doing what
it was asked to do, and the AI is the part that has not been told. This task is where the telling happens, and where the
A6 comparison gets its meaning.

## In scope

1. **The forecast counts the men the muster will raise.** What `decide` predicts for a step includes the men the rule
   raises in that step at the tiles the nation holds and the point it has chosen.
2. **The AI sends its own muster point.** It names the tile, and moves it when moving it is the better play. With this
   landed the harness no longer has to send one for the AI's own matches.
3. **Its own golden update.** T-028's decide golden changes here, and only here. This is the task where changing what the
   AI decides is the point, and the golden exists to record that change rather than to forbid it.
4. **The comparison repeated on its own terms.** T-029's A6 seed and step count run again, with and without the AI's
   knowledge, so the two rounds' figures sit beside each other.

## Not in scope

- The rule's arithmetic: the rate, the counter's unit, the cap, the spill and the point command are T-029's and are not
  reopened here.
- The density, the decision in a worker, the march, and the drawing budget: stages 4 to 6, in their own tasks.

---

## File 2: `loop/tasks/T-030-the-ai-learns-the-muster/acceptance.md`

# T-030 - Acceptance

- [ ] **A1. The forecast counts the men the muster will raise.** On a fixed fixture a test pins the AI's predicted men for
  a step against the men the engine's own muster tick raises in that step, and the prediction is the measured one rather
  than a second opinion about it.

- [ ] **A2. The AI sends its own muster point.** A test pins the tile it chooses and an order stream the engine accepts at
  seed 7, with no refusal; and with the AI sending it, the match's own muster option is no longer what puts a point on the
  board in the AI's matches.

- [ ] **A3. The golden is updated in this task, with both figures stated.** T-028's decide golden changes here and nowhere
  else; the evidence states the decisions before and after, and says why the change is the point of the task rather than a
  regression to be hidden.

- [ ] **A4. The comparison with T-029's A6 is measured and set beside it.** Seed 7, forty steps, the treasury never
  negative, the men and the gold per step and per second stated with the box that produced them, next to T-029's 870 men
  and +5.425 / -1.45 a step, so the effect of knowing is visible rather than asserted.

- [ ] **A5. The change is confined.** The rate, the counter's unit, the cap and the spill are untouched, the density is
  still 24x18, and `MARCH_TICKS_PER_HEX` is unchanged.

---

## File 3: a section for `loop/README.md`, after "The board is read from origin, not from your checkout"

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
