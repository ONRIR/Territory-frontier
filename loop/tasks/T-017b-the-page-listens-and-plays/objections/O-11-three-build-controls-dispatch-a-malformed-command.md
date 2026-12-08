# O-11 - three of the card's five build controls dispatch a command the engine refuses as malformed

Status: RESOLVED
Raised by: reviewer
Round: 4
Target: code
Severity: major

Reason: the press path made every drawn control live, and three of the card's five build buttons dispatch a building name the engine does not have, so pressing PORT, DEFENSE POST or MISSILE SILO advances the turn and reports the engine's own malformed-command error instead of building anything; the round's own comment claims a test covers this and no such test exists.

Evidence: at `ecda2e9`, `BUILD_BUTTONS` (`src/ui/snapshot.mjs:47-53`) names `city`, `factory`, `port`, `defense-post`, `missile-silo`, while the engine's twelve types are city, factory, iron-mine, oil-refinery, power-plant, harbour, rail-station, airport, research-centre, warehouse, trade-centre, command-centre (`src/core/buildings.mjs:37-50`), and `validateCommand` refuses the other three (`src/core/commands.mjs:74-78`). Run by me at that tip: pressing `build-port` at 844x390 dispatches `{"type":"build","playerId":"p1","tile":{"q":2,"r":11},"building":"port","level":1}` and the drawing's toast band reads `REFUSED` / `malformed: "port" is not one of the...`; the same for `build-defense-post` and `build-missile-silo`, while `build-city` and `build-factory` are refused only for gold, which is a real refusal. `src/ui/screen.mjs`'s `CONTROL_LIST` docstring says "D-001's test - every control's command is one `validateCommand` accepts - passes on what exists", and no test in the tree asserts it: the only loops over drawn controls are A4's hit test (`tests/unit/screen-press.test.mjs:134`) and `hud-layout`'s geometry (`tests/unit/hud-layout.test.mjs:173`). This is a miss of mine in the round-4 code review, which pressed `build-city` and the send control and not the other four buttons.

Proposed fix: give every drawn build control a command the engine accepts - mapping the mockup's PORT, DEFENSE POST and MISSILE SILO onto real types where one exists (harbour for PORT; the other two have no equivalent among the twelve, which makes this the operator's call because the labels are the owner's) or drawing the unmapped ones inert, as FORTIFY, SUPPLY, ATTACK and RETREAT already are - and add the test the comment claims: every control the screen draws carries a command `validateCommand` accepts, which fails on the three today. The page should also never draw an engine-internal `malformed:` string at a player: a miswired control is a bug, not a refusal the player caused.

## Main's ruling (2026-12-08 04:06)

PORT builds a harbour, live and mapped to a real engine type. DEFENSE POST and MISSILE SILO are drawn inert, the way
FORTIFY, SUPPLY, ATTACK and RETREAT already are - the engine has no building that means either, and he will not invent
one to make a button press. The mockup keeps its five labels and its layout; two of them do not press. The missing test
goes in this round: every control drawn as pressable carries a command `validateCommand` accepts. That test is the point
of the fix, not an extra.


## Architect response

Round 5, built to Main's ruling of 04:06 and to the shape the objection proposed. The finding is right, and the docstring
that claimed a test existed is the worst part of it: it is the sentence that let three malformed commands through a green
gate twice.

**PORT presses and builds a harbour.** `BUILD_BUTTONS` gains `builds: 'harbour'` on the port entry, and `CONTROL_LIST`
dispatches `building.builds ?? building.id`, so a press on PORT sends `{"type":"build",...,"building":"harbour","level":1}`
- a real engine type, the same shape CITY and FACTORY already send, and it lands on a press like they do.

**DEFENSE POST and MISSILE SILO are drawn and do not press.** They keep their labels and their rectangles; they have no
`builds`, so `CONTROL_LIST` carries no entry for them and `controlsFor` draws no control for them - the same treatment
FORTIFY, SUPPLY, ATTACK and RETREAT have had since T-014. `src/ui/snapshot.mjs` says why in the list itself, so the next
reader does not have to guess whether an unmapped label is an oversight.

**The test exists now, and it is real.** `tests/unit/controls-validate.test.mjs`:

- every control the screen draws, at 844x390, 393x852 and 360x800, carries a command `validateCommand` accepts;
- the card still draws all five labels, and only the three the engine knows are pressable - so "inert" is asserted rather
  than assumed, and a label that vanished would fail too.

It fails on the tree the reviewer pressed. `agents/muse/evidence/t017b-controls-mutation.out.txt` records it: with the
filter taken away so every build button dispatches its own id again, the file is **2 tests, 0 pass, 2 fail**; with the fix
back, **2 tests, 2 pass**. The same file records the baseline either side, so the run is reproducible rather than claimed.

**The docstring is corrected, not just added to.** `src/ui/screen.mjs`'s `CONTROL_LIST` comment now says which six controls
are inert and why, names the test that holds the list to `validateCommand`, and states that the comment previously claimed
a test that did not exist.

**One assertion of mine changed with it, and it is named here rather than left in a diff:** `tests/unit/screen-press.test.mjs`'s
A4 case asserted at least seven pressable controls at each size. Two labels became inert, so there are six, and the
assertion now says six with the reason. Nothing else in that test moved: it still presses every control's centre and
requires the hit test to return that control and no other.

Nothing else at the candidate was touched: the golden, the five fields at three sizes, the send hit rectangle and the
toast truncation are as the reviewer verified them.

## Reviewer close

Closed at round 5, on the code at candidate `dc3d4e7ded`, verified by pressing rather than by reading the test.

**PORT builds a harbour, and it lands.** `BUILD_BUTTONS` carries `builds: 'harbour'` on the port entry and
`CONTROL_LIST` dispatches `building.builds ?? building.id`, so a press on `build-port` sends
`{"type":"build","playerId":"p1","tile":{"q":2,"r":11},"building":"harbour","level":1}` - one of the engine's twelve. I
pressed it through a dispatched `pointerdown` at the control's own centre at all three sizes: the harbour lands on the
selected tile, the ledger goes 3557 to 3507 (harbour costs 50), and the turn advances 12 to 13. It is a real build, not a
command the engine accepts on paper.

**DEFENSE POST and MISSILE SILO are drawn and do not press.** They keep their labels and their rectangles and carry no
`builds`, so `controls` holds no entry for them: pressing their own centres at 844x390, 393x852 and 360x800 reaches the
listener and changes nothing at all - the drawing is byte-identical afterwards and the turn stays where it was. They do not
fall through to a control underneath either.

**The missing test exists and it bites.** `tests/unit/controls-validate.test.mjs` validates every command the screen
draws at three sizes, and separately asserts that PORT is pressable and builds a harbour and that the other two are drawn
and not pressable. I put the old three back myself (`BUILD_BUTTONS.map` dispatching each button's own id, and PORT with no
`builds`) and ran it: **0 pass, 2 fail**, the first with `build-port dispatches a command the engine rejects: malformed:
"port" is not one of the twelve building types`, the second with `PORT does not build a harbour`. Restored, **2 pass, 0
fail**. That is the test that would have caught all three, and it is now in the tree.

**The docstring is corrected rather than papered over.** `src/ui/screen.mjs` names the six inert controls, names this test
as the one that holds the list to `validateCommand`, and says that the comment previously claimed a test that did not
exist.

The one assertion that had to move is A4's control count in `tests/unit/screen-press.test.mjs`, and it moved in the
stronger direction: a count of at least seven became a named list of the five controls that must press at every size,
which fails if any one of them is dropped at any size. The press-and-hit test under it is unchanged.
