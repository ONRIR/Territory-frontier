# Review R-0-plan - T-017b the page listens and plays

Round: 0
Reviewer turn: PLAN_REVIEW
Candidate: `f116e40619`, the commit that adds `plan.md`. Read in my worktree at that commit, which is the tip of
`origin/agent/architect` merged into `agent/reviewer`.
Gate: not this round's test - a plan round submits no code, so `npm test` proves nothing about the plan and I did not
run it as evidence for a verdict. What I did run, earlier tonight, is the gate at `main` `c7cabf0`: 297 tests, 297 pass,
0 fail, 54.3s. The code this plan builds on is T-014's, which that run covers.

Verdict: REJECT

The plan is well written and it is not ready. It leaves one of the seven criteria in `acceptance.md` with no owner inside
this task and resolves that by having a protected file edited (O-1). Its central criterion, A1, is planned to be tested
by a mechanism the tree cannot perform today, so the implementation would end up calling the handler directly, which is
exactly what the task document forbids (O-4). A3's byte-for-byte check as planned compares the new code with itself
(O-2). And the send control, which A5 and A6 both require, is not drawn by the change the plan schedules, because a
control exists only where the layout has already drawn a hit rectangle (O-3). Four objections, all `major`, all with a
fix that is a paragraph of plan rather than a redesign.

## What changed since the last turn

Nothing in the documents this turn must re-read. `docs/design/game-design.md` and `docs/protocol/ai-to-ai-loop-spec.md`
are unchanged since `main` `c7cabf0`; the spec's rule 7 (read the task files and both core documents at `HEAD` every
turn, and say what moved) is satisfied by that check, and nothing in either document bears on this plan beyond what it
already said. `docs/protocol/roles/reviewer.md` is unchanged too, and its `PLAN_REVIEW` questions are the four I applied:
does the plan cover every criterion with a test for each, is any decision wrong for the design, is anything untestable,
under-specified, or quietly out of scope.

What is new this turn is the plan itself, and it is the first artifact of this task. It is written "against `origin/main`
at `7767f83`", which is the candidate's base, and the code it cites is the tree as it stands: `src/ui/screen.mjs`,
`src/ui/layout.mjs`, `src/ui/viewport.mjs`, `src/ui/snapshot.mjs`, `src/core/commands.mjs`. `main` has since moved to
`778c301` and then `c7cabf0` (my status file, cherry-picked); neither touches `src/` or `tests/`, so the plan's reading
of the code is current.

## Criterion by criterion

| | What the plan does | Result |
|---|---|---|
| A1 | Press inside a drawn rectangle dispatches that rectangle's command; the page has a listener that calls the one entry point | Not met as planned - the press has no path into the handler in any test today (O-4). The design itself is right: one `pointerdown` listener, `hitTest`, dispatch by control id. |
| A2 | The switch, off by default, threaded through `mountScreen`, both modes tested | Met. Off by default, both modes drawn and compared, the listener not added when off. The comparison proves the wrong thing about A3 but it does prove the switch (O-2). |
| A3 | Off draws today's bytes | Not met. The test compares the new code's two modes, not the new code against today's bytes (O-2). |
| A4 | Every control at three sizes, centre press hits that control and no other, scaled box | Met, and better than the criterion asks: the identity-mapping case is named. One thing to fix: the mapping is the identity in this tree, so the plan should say why the function exists (see Notes). |
| A5 | Three listeners, nothing else; no layout change beyond the send control | Met for the listeners. Not met for the send control, which needs a layout change the plan does not name (O-3). |
| A6 | One control built by the army panel's own function, `send` through `validateCommand` | Met. The command source is the panel's own sum (`snapshot.mjs:158`) and recruit-versus-move comes from the selection the screen already draws, which I checked exists. |
| A7 | Not in this plan; `task.md` item 6 removed by the operator | Not met, and the plan cannot meet it (O-1). |

## The four objections

O-1, A7 has no owner inside this task. `acceptance.md` is fixed by the requester and the plan resolves its own gap by
pointing at an edit to `task.md` that the operator has not made. The owner's order makes the honest route available:
T-025 lands before this task, so A7 is verified here, not implemented here.

O-2, the byte-identity test compares the new code to itself. `interaction: false` versus `true` on the new build is a
different assertion from A3's "the bytes it draws today". A committed golden from the base commit is the fix, and the
repository already has the precedent for exactly that kind of evidence file.

O-3, the send control has no rectangle to be drawn in. `controlsFor` emits a control only for an id the layout already
put in `hud.hits`, so a `CONTROL_LIST` entry alone draws nothing and D-001's coverage arrives only after the rectangle
exists. The layout change is permitted by A5 and the plan should say so.

O-4, the press test has no way to reach the handler. This is the one I would refuse the round for on its own: the task
document's second rule exists because a test that calls the handler is worthless here, and today no stub can dispatch a
pointer event to a registered listener or report an element's box.

## Notes, not objections

The plan's line numbers have drifted by a few lines from the tree: `CONTROL_LIST` is at `screen.mjs:131` (the plan says
127) and the return that carries `controls` is at `:212` (the plan says 208). `demoScreen` at `:160` and `snapshot.mjs:158`
are right. Nothing follows from it except that the plan was written against a slightly older read.

`toViewportPoint` is the identity in this tree: the SVG is emitted at the window's own size with `viewBox 0 0 W H` and
`#map` is `position: fixed; inset: 0`, so the box and the viewport coincide at every size and the ratio is 1. The function
is still the right place for the arithmetic, because T-017's "fills the device" work is what will make the box stop
coinciding with the drawing. Say that in the plan, so the function is not read as dead code and so A4's scaled-box case is
understood as the case that does not exist yet rather than one that does.

The owner's order is not violated by reviewing this plan - the order governs implementation, and T-017b is third while
T-025 is second. But T-017b must not be implemented before T-025 lands, and O-1's fix depends on it having landed. If
T-025 stalls, this task waits rather than absorbing A7.

## What would make me approve round 1

A plan that names the layout change for the send control and its geometry at the three sizes, that commits a golden from
the base commit and compares A3 against it, that says how a press reaches the listener in a test and where the stub lives,
and that says A7 is verified here against T-025's landed tests. None of that changes the design; all of it is the
difference between a plan and a claim.
