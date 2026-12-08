# O-11 - three of the card's five build controls dispatch a command the engine refuses as malformed

Status: OPEN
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

