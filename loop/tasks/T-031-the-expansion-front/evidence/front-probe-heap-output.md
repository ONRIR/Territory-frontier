# T-031 plan probe 2 - the queue's shape against the queue's arithmetic

Script: loop/tasks/T-031-the-expansion-front/evidence/front-probe-heap.mjs
Command: node loop/tasks/T-031-the-expansion-front/evidence/front-probe-heap.mjs (from the worktree root)
Date: 2026-12-10

```json
{
  "script": "loop/tasks/T-031-the-expansion-front/evidence/front-probe-heap.mjs",
  "date": "2026-12-10",
  "box": "the architect's Linux box, node v22.23.5, 1 cpus",
  "operation": "N pushes then N pops, median and worst over the rounds, and microseconds per push-or-pop",
  "results": [
    {
      "entries": 432,
      "rounds": 20,
      "typedHeapMs": {
        "p50": 0.034,
        "worst": 0.528,
        "perOpUs": 0.039
      },
      "objectArrayResortMs": {
        "p50": 1.142,
        "worst": 3.483,
        "perOpUs": 1.321
      }
    },
    {
      "entries": 3888,
      "rounds": 20,
      "typedHeapMs": {
        "p50": 0.221,
        "worst": 0.277,
        "perOpUs": 0.028
      },
      "objectArrayResortMs": "not run at this size (n^2 log n over 20 rounds)"
    }
  ]
}
```
