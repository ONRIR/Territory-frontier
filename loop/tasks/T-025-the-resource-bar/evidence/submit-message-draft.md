# The submit message for T-025's code round, written and not yet sent

The submit was refused at 05:18 EET on 2026-12-08 because this checkout's `main` holds two loop-state commits that
`origin/main` does not carry (`a0b5d6c` manual gate PASS, `ba700b4` architect took the turn) and `origin/main` has moved
past them, so `git push origin main` is a non-fast-forward. Nothing else blocks it: the gate on the submitted tree is
green.

To finish: `git fetch origin`, merge `origin/main` into `main` in the main checkout (`/tmp/tf`), push `main`, then

    node loop/orchestrator.mjs submit architect --task T-025-the-resource-bar --message "$(cat loop/tasks/T-025-the-resource-bar/evidence/submit-message-draft.md | sed -n '/^T-025 code round/,$p')"

and push `main` and `agent/architect` by hand afterwards (`GIT_ASKPASS=/tmp/askpass.sh GIT_TERMINAL_PROMPT=0`).

---

T-025 code round, submitted for review. Gate on this tree: PASS 329/329 (loop/tasks/T-017b-the-page-listens-and-plays/gate/gate-manual-2026-12-08T03-16-06-923Z.log), measured after the run.

WHAT THE BAR NOW IS
- `RESOURCE_ROWS` in `src/ui/snapshot.mjs` is the one table: ids from the engine's `RESOURCES`, labels and glyphs on the row (A-103), and `resourceRowsFor` computes every value and delta with the acceptance table's own calls - `stocksOf`, `nationIncome`, `nationYield`, `Object.hasOwn(UPKEEP,'food')` - with the invented arithmetic deleted. `GLYPHS` carries the seven new shapes and is exported, so A1 asks the drawing's own table.
- Nine rows, three chip rows in landscape (strip 90) and four in portrait (120), the send control keeping its own row.
- A8's army row in the card: the army's own gold from `armyUpkeep`, and the count per unit type from the same records the ARMY total sums. The engine names eight unit types, so the band holds four and lists the types the nation has, in engine order, with `+N` for the rest.

MAIN'S 05:10 RULING (Option 1a), as written: `CARD_ARMY_ROW` is 14; the card grows by exactly 14, the rail gives up exactly 14, and the map frame does not move. `hud-layout` asserts all three numbers, `screen-a3-diff` names the card in A3's diff with the two numbers and the one string it gains. The base geometry keeps the card it had, so the T-017b golden is still byte-identical.

PORTRAIT HEIGHTS, from the real fitted map rectangle. The banded arrangement holds only where the leaderboard's band carries the rows it has:
- 393 wide: two nations from 755 tall, three from 813, eight from 1103. At 393x852 the demo's two nations are banded; an eight-nation board there is T-003.
- 360 wide: two nations from 734, eight from 1082.
Correction owed: my first list said banded was unreachable on a phone; that was measured with `rows` left at its default of eight. With the rows the screen actually has, the threshold falls as Main said it would.

A9 RENDERS: drawn at 844x390 and 393x852 and looked at. The nine rows, the send row and the army row all fit; portrait's cells were seven pixels each at the landscape widths and a three-letter label could not be read, so portrait's cost pair gives up 14 pixels to them. Caveat, stated rather than buried: the PNGs come from ImageMagick, which ignores `textLength`, so the title and the turn number collide in the PNG while the SVG puts them 6 pixels apart (title 6..110, turn 116..150.7). A browser screenshot is the faithful check and is still owed.

THINGS THE REVIEWER SHOULD LOOK AT HARDEST
- `screen-step.test.mjs`'s O-15 test is superseded, not weakened: T-025's A4 and D-004 make every delta a per-turn estimate, so no chip reports a movement and O-15's two readings cannot disagree. The test now pins the replacement rule.
- `screen-a3-diff`'s strip-level half moved to the new golden the reviewer draws (A-102 point 1). What remains is the geometry those counts stood for, and the bar's own numbers are the reviewer's to pin.
- The portrait field step's floor goes from D-006's 24 to one row, 14, because the army band takes 12 pixels and a gap out of the same column.
- `src/ui/snapshot.mjs`'s economy import is one line: `demo/build.mjs`'s inliner strips single-line imports only.
- A6's mutation record is `loop/tasks/T-025-the-resource-bar/evidence/a6-the-bar-follows-the-engine.out.txt`: `stocksOf` stops reading the treasury, A5 and A10 fail, then it is reverted. A3's expectation is computed from the same engine functions the UI calls, so it proves the UI passes the engine's inputs correctly and not the engine's arithmetic - that is the engine's own tests' business under A13.
