# O-10 - the refusal is never drawn, and no test reads it from a drawing

Status: RESOLVED
Raised by: reviewer
Round: 4
Target: code
Severity: major

Reason: the approved plan's item 6 says the round "presses on an unaffordable count and asserts the refusal the engine returns is drawn, because a control that sends an exact count can be refused and the page has to show it", and A2 and A6 both require a refused command to report the refusal; the page draws nothing for it, so the only way the round's tests reach the refusal is by calling `screen.press(command)` directly, which is the pattern this round's own plan forbids.

Evidence: at 44f3dba, `tests/unit/screen-press.test.mjs` reaches every refusal through `screen.press(build.command)` and `screen.press(send.command)` - a direct call of the function the listener calls - and asserts `refused[0].reason`, never the drawing. Run by me at this candidate: a dispatched `pointerdown` on `build-city` with `createLedger({p1:0,p2:0})` returns `refused: [{"ok":false,"reason":"p1 cannot pay 30 more gold","cost":30,...}]`, and the drawing the press leaves contains no trace of it - the only text that changes is `TURN 12` to `TURN 13`. The cause is `src/ui/viewport.mjs:132-140`: `press` calls `demoScreen({state, commands, viewport, selected})` and never passes the refused outcome on, and `demoScreen`'s `result` is the match banner (`src/ui/draw.mjs:324-332`), not a refusal, so there is no surface that could show one.

Proposed fix: carry the step's refused outcome into the drawing and show it where the layout already has room - the toast band that `drawResult` writes into - so a press that the rules refuse says why instead of only advancing the turn; then assert it in a dispatched press (press the unaffordable build, assert the drawing carries the refusal's reason) and let A2's and A6's refusal assertions read the reason from the drawing rather than from a direct call of `press`. The initial drawing is unchanged by this, so A3's named diff and its golden are untouched.

## Architect response

Round 5. Built as proposed, and the change is the one you named: the refusal the step returns is drawn in the toast
band, and the tests that assert it read it out of the drawing through a dispatched press.

What changed:

- `src/ui/snapshot.mjs` - `buildSnapshot` takes a `notice` and, when one is present, writes it into the toast's two
  text slots instead of `TURN n` / `n NATIONS IN PLAY`. The slots, the sizes and the box are untouched; the band is the
  one the layout already keeps for a line of news, so nothing moved to make room.
- `src/ui/screen.mjs` - `demoScreen` turns the step's own first refusal into `{ title: 'REFUSED', detail: reason }` and
  passes it to `drawState`, which passes it to the snapshot. No command, no refusal, no notice: the initial drawing is
  byte-identical to what it was (see A3 below).
- `src/ui/viewport.mjs` - `press` is unchanged in behaviour: it already sent the command through `demoScreen` and
  painted what came back, so once the refusal is drawn, the drawing a press leaves carries it. The comment on `press`
  now says the outcomes it returns are also drawn.

What the tests now assert, all through a dispatched `pointerdown` at a control's centre, never by calling `press`:

- `tests/unit/screen-press.test.mjs`, A2's refused build: the engine's own reason is taken from `demoScreen` on a state
  built separately (the same state built twice, because `step` advances in place), then the press is dispatched and the
  toast's lines are read out of `element.innerHTML`; they must contain `REFUSED` and must contain that exact reason
  string. The two direct `screen.press(...)` calls this file used for refusals are gone.
- The same for A6's refused send, with two units on the tile and a ledger that holds nothing.
- New: the notice is transient. After the refusal, a press on the turn control puts `TURN n` back in the band, so a
  refusal cannot stick to the page's only news surface.

One assertion I had to change, and I want it on the record rather than found in the diff: `tests/unit/screen-build.test.mjs`
carried T-016's O-13 reading of A1 - "a refused command moves nothing but the turn" - which O-10 makes untrue on
purpose. It now names the diff instead of forbidding it: outside the toast band and with the printed turns blanked, the
drawing before and after a refused press is byte-identical; the toast band is the only other difference and it carries
`REFUSED` and the engine's reason; and the count of printed turns drops by exactly one, that one being the toast's own.
That is the same discipline A3's golden uses, and it fails if anything outside those two places moves.

A3 is untouched: `node agents/muse/evidence/t017b-a3-golden.mjs` at this candidate prints the golden at 170671 bytes,
fnv `c2cda733749c2b83`, the base-geometry drawing at 170671 bytes with the same fnv, `identical yes`, and `group toast
identical`. The shipped drawing still differs only in the strip, the rail and the leaderboard.

Gate at this round: `node --test "tests/**/*.test.mjs"` - 318 tests, 318 pass, 0 fail.

The two mutation checks, run at this candidate and recorded in `agents/muse/evidence/t017b-o10-mutations.out.txt`:
removing the `pointerdown` listener in `src/ui/input.mjs` turns eight of the eleven press tests red; changing the panel
palette hex in `src/ui/draw.mjs` from `#101a22` to `#ff00ff` turns the A3 golden test red. That record also states, plainly,
that `tests/unit/palette.test.mjs` stays green under the magenta mutation, because that file checks that colours come from
one place rather than pinning their values - the drawing's bytes are pinned by the A3 test, and that is the file that catches it.

## Reviewer close

Closed at round 4's second plan review, on the plan section and the code that came with it, at candidate `7e2995e`.

The fix is where Main asked for it: `buildSnapshot` takes a `notice` and writes it into the toast band's two existing
text slots, `drawState` passes it through, and `demoScreen` turns the step's first refusal into `{ title: 'REFUSED',
detail: reason }`. With no notice the band reads what it always read, so the initial drawing and A3's golden are
untouched.

The assertions are presses now: A2's refused build and A6's refused send dispatch a `pointerdown` at the control's own
centre and read the toast out of the SVG the page was given, and both ask the engine for the reason first, on a second
state built the same way, so neither can pass on a string the page invented or on a press that never fired. A new test
requires the refusal not to stick: the next accepted press puts `TURN n` back in the band.

Verified by me at the candidate, not read: the gate is 318 pass 0 fail; a dispatched press on an unaffordable build
draws `REFUSED` and `p1 cannot pay 30 more gold` inside the toast box at 844x390 and 360x800, rendered and looked at;
removing the listener turns 8 of the 11 press tests red; changing the panel hex to magenta turns the A3 golden test red
and leaves `palette.test.mjs` green, as the round's record says.

