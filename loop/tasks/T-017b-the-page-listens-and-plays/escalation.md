# Escalation - T-017b-the-page-listens-and-plays

At: 2026-12-08T01:12:16.629Z
Reason: Round cap reached: 4 of 4 review rounds used and the Reviewer still rejects.
Round: 4 of 4

The orchestrator does not arbitrate substance. It stops the loop and puts both positions
in front of the human, who decides with:

```
node loop/orchestrator.mjs resolve T-017b-the-page-listens-and-plays --decision <STATE> --note "why"
```

## Reviewer position

- loop/tasks/T-017b-the-page-listens-and-plays/objections/O-10-the-refusal-is-never-drawn.md [major]
  Reason: the approved plan's item 6 says the round "presses on an unaffordable count and asserts the refusal the engine returns is drawn, because a control that sends an exact count can be refused and the page has to show it", and A2 and A6 both require a refused command to report the refusal; the page draws nothing for it, so the only way the round's tests reach the refusal is by calling `screen.press(command)` directly, which is the pattern this round's own plan forbids.
  Evidence: at 44f3dba, `tests/unit/screen-press.test.mjs` reaches every refusal through `screen.press(build.command)` and `screen.press(send.command)` - a direct call of the function the listener calls - and asserts `refused[0].reason`, never the drawing. Run by me at this candidate: a dispatched `pointerdown` on `build-city` with `createLedger({p1:0,p2:0})` returns `refused: [{"ok":false,"reason":"p1 cannot pay 30 more gold","cost":30,...}]`, and the drawing the press leaves contains no trace of it - the only text that changes is `TURN 12` to `TURN 13`. The cause is `src/ui/viewport.mjs:132-140`: `press` calls `demoScreen({state, commands, viewport, selected})` and never passes the refused outcome on, and `demoScreen`'s `result` is the match banner (`src/ui/draw.mjs:324-332`), not a refusal, so there is no surface that could show one.
  Proposed fix: carry the step's refused outcome into the drawing and show it where the layout already has room - the toast band that `drawResult` writes into - so a press that the rules refuse says why instead of only advancing the turn; then assert it in a dispatched press (press the unaffordable build, assert the drawing carries the refusal's reason) and let A2's and A6's refusal assertions read the reason from the drawing rather than from a direct call of `press`. The initial drawing is unchanged by this, so A3's named diff and its golden are untouched.

## Architect position

See loop/tasks/T-017b-the-page-listens-and-plays/plan.md and the "## Architect response" sections of the objection files.

## The decision

Force DONE (the human accepts the risk), send it back to CHANGES_REQUESTED with an
instruction, or reset to PLAN. The note becomes part of the record.

## Human decision (2026-12-08T01:12:55.703Z)
CHANGES_REQUESTED: O-10 only: carry the refused outcome from viewport.mjs press() into the toast band and assert it from a dispatched press through the listener, not by calling screen.press directly. Nothing else changes; A3's golden must stay byte-identical. A2, A6 and A7 are out of scope for this round.
