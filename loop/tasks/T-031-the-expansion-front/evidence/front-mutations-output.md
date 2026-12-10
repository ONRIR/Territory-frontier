# T-031 mutation record - four rules removed or inverted, six front test files

Script: loop/tasks/T-031-the-expansion-front/evidence/front-mutations.py
Command: python3 loop/tasks/T-031-the-expansion-front/evidence/front-mutations.py (from the worktree root)

```text
date 2026-12-10 host modal Linux-7.3.4-x86_64-with-glibc2.35
heap order inverted: pass 34 fail 2
    not ok 16 - A2: the heap pops lowest key first, and a tie goes to the lower tile index
    not ok 18 - A2: a random sequence comes out sorted by (key, index), the whole total order
budget ignored: pass 30 fail 6
    not ok 8 - A3: a budget of one and a half plain hexes takes one, then two, then one - nine in six ticks, not six
    not ok 9 - A3: the same budget over dear hexes takes fewer - mountains cost two, so four in six ticks
    not ok 10 - A3: at today's tick the front takes fifteen plain hexes a tick through advance, and the queue is not emptied by it
    not ok 11 - A3: with no target the front is idle and the budget is not banked
    not ok 20 - A2: a captured hex's unowned neighbours join the queue, and the queue holds each tile once
    not ok 29 - A3: a hex with a defender costs the attacker men and takes the defender's, and the hex falls when the men are enough
loss zeroed: pass 31 fail 5
    not ok 26 - A3: the attacker's loss grows with the defence and the terrain, and falls with the share of the army committed
    not ok 27 - A3: the defender never loses more than it had, and is not charged the attacker's whole bill
    not ok 28 - A3: bad arguments are refused, not guessed
    not ok 29 - A3: a hex with a defender costs the attacker men and takes the defender's, and the hex falls when the men are enough
    not ok 30 - A3: a hex whose loss exceeds the men committed does not fall; the front spends what is left and stops, and says why
neighbours not joined on capture: pass 33 fail 3
    not ok 8 - A3: a budget of one and a half plain hexes takes one, then two, then one - nine in six ticks, not six
    not ok 10 - A3: at today's tick the front takes fifteen plain hexes a tick through advance, and the queue is not emptied by it
    not ok 20 - A2: a captured hex's unowned neighbours join the queue, and the queue holds each tile once
```
