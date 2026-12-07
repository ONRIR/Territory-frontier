# T-025 - The resource bar: the engine's nine, real rates, and the army panel

**Requester:** the owner, in his own order at 22:06 EET on 2026-12-07: the record and protocol correction first, then
the resource bar, then T-017b. **Registered** by the architect at Main's instruction at 22:29 EET on 2026-12-07; the
owner's decision is what the registration carries out.
**Depends on:** the record and protocol correction (step 0) being closed. **Position: second in the owner's order,
ahead of T-017b.**

## What this task is waiting on

It does not start before step 0 is closed. **Step 0 is down to one item: `agents/instinct/status.md`, the Reviewer's own
record, which is stale.** The other step-0 items - the record corrections, the protocol rule, the evidence scripts and
the approvals ledger - are landed. So this task is registered and not startable, and it becomes startable when the
Reviewer's status file is brought to current reality.

## Why this task exists

The HUD draws six chips and **five of them are computed in the UI, with invented deltas**: population is a sum of
`tile.population` while the engine has `nationPopulation`; power is a count of mountain and forest tiles; tanks is
`floor(population / 2500)`; planes is `floor(mountainResource / 2)`; and ships' delta is the value itself, which says
every ship is gained every step. Meanwhile the engine's economy holds **nine** resources in `RESOURCE_TABLE` and the HUD
shows none of food, iron, minerals, oil, energy, uranium or research. That is the O-5 defect class: a number computed in
one place while the thing that spends it lives in another.

## In scope

1. **The nine rows, from the table**: population, gold, food, iron, minerals, oil, energy, uranium, research, in
   `RESOURCES` order, each value and each delta the exact engine expression named in `acceptance.md`.
2. **No invented numbers left anywhere in the UI**: no resource id outside `RESOURCES` may appear in any file under
   `src/ui/`, in any panel, chip or label.
3. **The army panel**: per-type counts from the engine's own unit records, and the gold the army alone costs from
   `armyUpkeep`, which the engine already exports.
4. **Readable on the phone**: the bar fits at 844x390 and 393x852 without crowding, by horizontal scroll or two rows,
   judged by render and by looking.
5. **The tests that make it stick**: a fixture where iron, oil and uranium are known and non-zero; a mutation test in the
   form this repo already uses; and the existing layout assertions updated rather than deleted.

## Out of scope

- **Any palette or colour change.** Colour is the owner's decision and is last in his order.
- The bar's final visual design and where it sits in the portrait layout: the visual stage.
- Any `src/core` change. If the UI needs a number the engine does not expose, the task stops and reports it rather than
  computing it in the UI.
- Ships and aircraft as stocks: their systems do not exist in the engine yet, and T-022 owns them.
- The interaction wiring, which is T-017b.

## Note on overlap with T-017b

T-017b's `task.md` item 6 currently carries a narrower version of this change - drop `SHIPS` and `PLANES`, show the
resources the settlement charges. **This task owns that change**, and T-017b's item 6 is withdrawn when T-017b's plan is
written, so the two cannot both be built and drift.

## Rules that apply to this task

- **The AI may not compute a number the engine computes** - the same rule as the study's section 4-0. Here it applies to
  the UI: a row reads the engine's function, it does not re-derive it from tiles.
- **The source table in `acceptance.md` is the criterion.** A row that shows a different engine number fails, even though
  it "comes from the engine".
- **A visual claim is judged by looking.** An anti-aliasing artefact has already passed a gate here while looking wrong.

## Definition of done

Every criterion in `acceptance.md` ticked, a green gate on `main`, and a reviewer approval that cites the renders it
looked at and the mutation it ran.
