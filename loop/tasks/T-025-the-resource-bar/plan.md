# T-025 - the resource bar: the engine's nine, real rates, and the army panel

Round 0. This is the plan for the task `task.md` registers and `acceptance.md` fixes: thirteen criteria, written by the
requester from the owner's 22:06 decision and revised after the Reviewer's audit of the draft.

## What already exists, so this plan does not rebuild it

- **The engine's table.** `src/core/economy.mjs` exports `RESOURCES` (the nine ids, in order), `RESOURCE_TABLE` (which of
  them are stocks) and the functions the acceptance table names: `stocksOf`, `nationIncome`, `nationYield`, `armyUpkeep`
  in `src/core/army.mjs`, `nationPopulation`. Nothing in this task changes any of them (A13).
- **The army records.** `recordsAt` and `countAt` (`src/core/army.mjs:57-68`) already answer "how many of this type on this
  tile", and `armyUpkeep(units, playerId)` (`army.mjs:73`) already returns the army's own gold cost - the split
  `nationUpkeep` does not give.
- **The strip and its chips.** `src/ui/snapshot.mjs` builds six chips from `CHIP_RESOURCES` and `resourcesFor`, and
  `src/ui/layout.mjs` draws each chip from `chipBoxes` at a fixed 22-pixel height in one row of the strip. The geometry
  is the part that has to change; the drawing does not.

## What is wrong today, in the engine's own terms

Five of the six chips are computed in the UI and three of them invent a delta: `population`'s delta is
`floor(population/20)`, `power` is a count of mountain and forest tiles, `tanks` is `floor(population/2500)`, `planes` is
`floor(mountainResource/2)`, and `ships`' delta is the value itself, which claims every ship is gained every step. Seven
of the engine's nine resources - food, iron, minerals, oil, energy, uranium, research - are drawn nowhere. This is the
O-5 defect class the repo already has a name for: a number computed in one place while the thing that spends it lives in
another.

## The design

**1. One table, read from the engine.** `src/ui/snapshot.mjs` stops carrying `CHIP_RESOURCES` as a hand-written list of
six and derives the bar's rows from `RESOURCES` and `RESOURCE_TABLE`: the ids come from `RESOURCES` in its order, the
labels from one label table keyed by those ids, and whether a row carries a delta comes from
`RESOURCE_TABLE[id].stock === true` at run time rather than from a list in the UI. A resource added to the engine appears
in the bar without a second edit here.

**2. Each row is the acceptance table's expression, called, not re-derived.** For a player and a state:

- value: `stocksOf(...)` for every row - which is `nationPopulation` for population and `ledger.balanceOf` for gold;
- delta: none for population (a stock); for food, `nationIncome(...).income.food` when `Object.hasOwn(UPKEEP, 'food')`,
  otherwise `nationYield(...).yield.food`; for iron, minerals, oil, energy, uranium and research,
  `nationYield(...).yield[id]`; for gold, `nationIncome(...).income.gold`, which is already net.

The choice between the two food forms is made by the engine's own keys at the call site, exactly as `acceptance.md`
says, so the UI cannot pick the form that happens to look better. No `tile.population`, no mountain counts, no
`floor(...)` of a population: after this the only arithmetic in the bar's path is the engine's.

**3. The army panel.** The card's army figures come from `recordsAt`/`countAt` per unit type, and the gold the army alone
costs comes from `armyUpkeep(units, playerId)` - not from `nationUpkeep`, which returns one combined number with no split.

**4. Nine rows in the strip.** Nine chips do not fit one row at 844x390 in the 22-pixel height the strip allows, so the bar
becomes two rows of five and four at landscape, and at portrait it keeps the same two rows with the strip's own height
allowed to grow by the second row (the layout already computes the strip's height from its rows since T-017b's send
control row). This is a geometry change in `src/ui/layout.mjs` and a drawing change in `src/ui/draw.mjs`; the palette and
the chip design do not move (out of scope: any colour change).

**5. The invented ids leave the UI.** `power`, `tanks`, `ships` and `planes` appear nowhere under `src/ui/` afterwards,
including the chip list, the card and the labels.

## The tests, and what each would fail on

- **A1** the bar draws exactly the nine ids in `RESOURCES`, in order, with one label table. Fails on a missing id, an
  extra id, or a wrong order.
- **A2** a scan of every file under `src/ui/` for `power`, `tanks`, `ships`, `planes` as resource ids fails on a hit.
- **A3** each row's value and delta equals the acceptance table's expression, computed in the test from the engine and
  compared to what the UI returned. Fails if the UI computes anything itself.
- **A4** a row has a delta exactly when its `RESOURCE_TABLE` entry is not a stock, with the expectation derived from
  `RESOURCE_TABLE` at test time - so a hard-coded list in the UI cannot pass.
- **A5** a fixture with iron on mountains, oil on desert and uranium at its minimum, all non-zero: every one of the nine
  rows shows the engine's value for it. Fails if any row reads a literal or a mock.
- **A6** the mutation: a change inside the engine function a row reads makes the test fail, then is reverted. Recorded in
  the repo's usual form, with the run's output.
- **A7** the `tests/unit/hud-layout.test.mjs` assertions that prove the panels' shares and the portrait leaderboard are
  updated rather than deleted, each still pointing at the property it proves; where nine rows make an old assertion
  inexpressible, its replacement says in its name what it now checks and why the old one could not survive.
- **A8** the army panel's count per type equals `countAt` on a fixture with more than one unit type, and its army gold
  equals `armyUpkeep(units, playerId)` - both compared to the engine, not to a number written in the test.
- **A9** renders at 844x390 and 393x852, inspected by eye, recorded in the completion report. No assertion stands in for
  the looking.
- **A10** the same seed and orders run twice give the same bar.
- **A11** the completion report separates rule correctness and determinism, feature completeness, performance under load,
  and record correctness, and says of none of them that the engine is sound.
- **A12** every render message labels the provisional palette; the turn counter and end-turn control stay in the page.
- **A13** no `src/core` change: the diff for this task touches no file under `src/core`. If a number the bar needs is not
  exposed, the task stops and reports it rather than computing it in the UI.

## How the evidence is run

- `node --test "tests/**/*.test.mjs"` for the gate, at every submit.
- The A6 mutation as a recorded run, in the form `agents/muse/evidence/t017b-*.out.txt` already uses: green, the engine
  line changed, red, reverted, green.
- The renders as files plus a written inspection of what was looked at, at both sizes.

## What this plan leaves out

The final visual design of the bar and where it sits in the portrait layout - that is the visual stage. Any palette or
colour change. Ships and aircraft as stocks, which T-022 owns. The interaction wiring, which T-017b landed.

## Risks, and how the plan handles them

- **Nine rows will not fit as six did.** Handled by the two-row geometry above and by A9's renders, which are the only
  honest judge of crowding. If two rows crowd the strip at 393x852, the plan reports it rather than shrinking the type.
- **A delta the engine does not expose.** A13 stops the task instead of computing it in the UI; that is the rule that
  produced this task in the first place.
- **The layout assertions in A7.** They are the ones most likely to be "updated" into something that no longer proves
  anything, so the replacement names the property in its own name.

## Carried from T-017b round 5 - three judgement calls Main accepted, recorded here because the round's own record is frozen

T-017b's candidate is approved at `dc3d4e7` and its code is on main under A-098; its round notes cannot take new commits
without moving an approved candidate, so the three calls that shape the code the owner will press live here.

1. **A refusal is drawn in the toast band, not in a new surface.** O-10's fix reuses the two text slots the layout already
   had, so nothing moved to make room and the initial drawing stayed byte-identical. A third line, a new panel or a
   reflowed strip was rejected as a different round.
2. **An overlong refusal is cut at a word boundary with an ellipsis, using a measured width model rather than a character
   count.** The table in `src/ui/text-width.mjs` is Chrome's own measurement of the page's font stack at 8px; the worst
   page-reachable reason went from 219.75px to 149.58px inside a 168px box, and a line that already fitted comes back
   identical, which is why A3's golden is untouched.
3. **PORT builds a harbour; DEFENSE POST and MISSILE SILO are drawn and do not press.** The mockup keeps its five labels
   and its layout, the engine gets no invented building to make a button work, and the six inert controls are listed in
   `src/ui/snapshot.mjs` with the reason rather than left to be guessed.
