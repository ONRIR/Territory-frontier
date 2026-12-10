# T-031 plan probe 1 - what a tick costs today

Script: loop/tasks/T-031-the-expansion-front/evidence/front-probe-tick.mjs
Command: node loop/tasks/T-031-the-expansion-front/evidence/front-probe-tick.mjs (from the worktree root)
Date: 2026-12-10

```json
{
  "script": "loop/tasks/T-031-the-expansion-front/evidence/front-probe-tick.mjs",
  "date": "2026-12-10",
  "box": "the architect's Linux box, node v22.23.5, 1 cpus",
  "results": [
    {
      "label": "no commands",
      "ticks": 300,
      "mapTiles": 432,
      "p50": 0.001,
      "p95": 0.004,
      "worst": 1.366,
      "men": 0,
      "owned": {
        "p1": 1,
        "p2": 1
      }
    },
    {
      "label": "AI orders, both nations",
      "ticks": 300,
      "mapTiles": 432,
      "p50": 1.338,
      "p95": 5.225,
      "worst": 13.564,
      "men": 514,
      "owned": {
        "p1": 1,
        "p2": 399
      }
    }
  ]
}
```
