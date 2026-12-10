# T-031 mutation record - nine rules removed or inverted, six front test files

Script: loop/tasks/T-031-the-expansion-front/evidence/front-mutations.py
Command: python3 loop/tasks/T-031-the-expansion-front/evidence/front-mutations.py (from the worktree root)

```text
date 2026-12-10 host modal Linux-7.3.4-x86_64-with-glibc2.35
heap order inverted: pass 38 fail 3
    not ok 19 - A2: the heap pops lowest key first, and a tie goes to the lower tile index
    not ok 21 - A2: a random sequence comes out sorted by (key, index), the whole total order
    not ok 25 - A2 (R-3): a queued hex someone else took leaves the queue without being claimed again, counted, or charged
budget ignored: pass 32 fail 9
    not ok 8 - A3: a budget of one and a half plain hexes takes one, then two, then one - nine in six ticks, not six
    not ok 9 - A3: the same budget over dear hexes takes fewer - mountains cost two, so four in six ticks
    not ok 10 - A3: at today's tick the front takes fifteen plain hexes a tick through advance, and the queue is not emptied by it
    not ok 11 - A3: with no target the front is idle and the budget is not banked
    not ok 12 - A3 (R-3): the budget compare tolerates float drift - ten ticks of 0.3 take exactly three plain hexes, not two
    not ok 14 - A3 (R-3 note): re-sending the order every tick at the dials' tick does not starve the front, because the credit carries
    not ok 23 - A2: a captured hex's unowned neighbours join the queue, and the queue holds each tile once
    not ok 25 - A2 (R-3): a queued hex someone else took leaves the queue without being claimed again, counted, or charged
    not ok 33 - A3: a hex with a defender costs the attacker men and takes the defender's, and the hex falls when the men are enough
loss zeroed: pass 36 fail 5
    not ok 30 - A3: the attacker's loss grows with the defence and the terrain, and falls with the share of the army committed
    not ok 31 - A3: the defender never loses more than it had, and is not charged the attacker's whole bill
    not ok 32 - A3: bad arguments are refused, not guessed
    not ok 33 - A3: a hex with a defender costs the attacker men and takes the defender's, and the hex falls when the men are enough
    not ok 34 - A3: a hex whose loss exceeds the men committed does not fall; the front spends what is left and stops, and says why
EPSILON removed from the budget compare: pass 40 fail 1
    not ok 12 - A3 (R-3): the budget compare tolerates float drift - ten ticks of 0.3 take exactly three plain hexes, not two
credit not reset when the queue empties: pass 40 fail 1
    not ok 13 - A3 (R-3): the credit is zero once the queue empties or the order ends, so a spare budget is not banked for the next order
queued hex already owned not skipped: pass 40 fail 1
    not ok 25 - A2 (R-3): a queued hex someone else took leaves the queue without being claimed again, counted, or charged
order not ended when the target is taken by gold: pass 40 fail 1
    not ok 41 - A1 (O-7): an order whose target is taken by the gold path ends, and the front does not run on across the map
credit zeroed on a re-order: pass 40 fail 1
    not ok 14 - A3 (R-3 note): re-sending the order every tick at the dials' tick does not starve the front, because the credit carries
neighbours not joined on capture: pass 37 fail 4
    not ok 8 - A3: a budget of one and a half plain hexes takes one, then two, then one - nine in six ticks, not six
    not ok 10 - A3: at today's tick the front takes fifteen plain hexes a tick through advance, and the queue is not emptied by it
    not ok 23 - A2: a captured hex's unowned neighbours join the queue, and the queue holds each tile once
    not ok 25 - A2 (R-3): a queued hex someone else took leaves the queue without being claimed again, counted, or charged
```
