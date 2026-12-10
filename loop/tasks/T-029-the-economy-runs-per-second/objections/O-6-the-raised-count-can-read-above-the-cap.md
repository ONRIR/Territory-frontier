# O-6 - The raised-kind count can read above the cap it is the subject of

Status: CARRIED
Raised by: reviewer
Round: 2
Target: build
Severity: minor
Carried by: T-031-the-expansion-front
Re-pointed 2026-12-10 17:49 EET by the loop operator, on Main's instruction: the task it was carried by, T-030, was
cancelled at 17:48 when the owner's review replaced the acquisition model the muster point belonged to (see
`loop/tasks/T-030-the-ai-learns-the-muster/cancellation.md`). The count is reworked where the cap is, which is T-031's
stage 2; the AI half of T-030 moves to the re-registered AI task when that lands, and if the count turns out to belong
there instead, the carry moves again then.

Reason: `noteRaised` in `src/core/muster.mjs` writes `raisedOn(state, playerId, tile) + 1` **after** `recruit` has put the
new man on the tile, and `raisedOn` heals the stored count to the men standing there. So the man the write is about is
counted twice: `min(stored, menAfterPlacement) + 1`. A tile whose raised man has left and which then receives a
replacement ends with a stored count of 2 under a one-man cap, and `raisedOn` reports 2 wherever two or more men stand on
that tile. That count is the value the cap is computed from, so it is the wrong number in the one place the rule reads it.

Evidence, on my box at the candidate.

The minimal reproduction, no AI involved - three owned tiles, the centre at `0,0`:

- ten ticks: one man raised on the centre, stored 1, `raisedOn` 1 - correct;
- `move` that man to the next tile: `menAt` 0, `raisedOn` 0 - the heal works in the direction it was written for;
- ten more ticks: the muster raises a replacement on the centre, and the stored count becomes **2** on a tile that holds
  one man, under `GARRISON_CAP_PER_TILE = 1`. `raisedOn` then reads 2 as soon as two men stand there.

In the seed-7 match, forty steps, counted at every step on every owned tile of both nations:

- **151** (step, player, tile) samples where `raisedOn` is above the cap, worst 2;
- **2187** samples where the stored count is larger than the men standing on the tile;
- the men are **not** affected at this seed: 870 men at step 40 with the count as it is and 870 with the fix below applied,
  and under `per-tile` a tile holding any raised man is closed to the muster either way. I could not construct a placement
  the drift changes in either mode. It is the count that is wrong, not the army.

Proposed fix: pass the pre-placement count from `roomFor`'s snapshot into `noteRaised` and write that plus one, so the heal
never counts the man being recorded. Measured on that patch, in the same run: over-cap samples 151 -> 0, men unchanged at
870. Two cases belong in the tests with it: the reproduction above (a replacement after the raised man leaves leaves the
count at 1), and the live-match invariant (`raisedOn` never above the cap on any owned tile at any step).

## Disposition (round 2, reviewer)

Carried, not fixed, because it changes no man at seed 7 (870 either way) and the count it corrupts is about to be reworked:
T-030 gives the AI the muster, and stage 2 of the owner's order replaces the one-man-a-tile cap with the area cap. The task
that reworks the cap owns this count; if the area cap lands first, the carrier moves with the work and this file says so
rather than being quietly closed.
