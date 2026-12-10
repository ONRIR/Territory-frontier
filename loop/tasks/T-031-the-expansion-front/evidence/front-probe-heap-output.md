# T-031 plan probe 2 - the queue's shape against the queue's arithmetic

Script: loop/tasks/T-031-the-expansion-front/evidence/front-probe-heap.mjs
Command: node loop/tasks/T-031-the-expansion-front/evidence/front-probe-heap.mjs (from the worktree root)
Date: 2026-12-10

```json
{
  "script": "loop/tasks/T-031-the-expansion-front/evidence/front-probe-heap.mjs",
  "date": "2026-12-10",
  "device": {
    "hostname": "modal",
    "platform": "linux",
    "release": "7.3.4",
    "node": "v22.23.5",
    "cpus": 1,
    "cpuModel": "AMD EPYC 9655 96-Core Processor",
    "totalMemGb": 2.09
  },
  "operation": "N pushes then N pops, median and worst over the rounds, and microseconds per push-or-pop",
  "results": [
    {
      "entries": 432,
      "rounds": 20,
      "typedHeapMs": {
        "p50": 0.033,
        "worst": 0.984,
        "perOpUs": 0.038
      },
      "objectArrayResortMs": {
        "p50": 1.062,
        "worst": 3.938,
        "perOpUs": 1.229
      }
    },
    {
      "entries": 3888,
      "rounds": 20,
      "typedHeapMs": {
        "p50": 0.224,
        "worst": 0.256,
        "perOpUs": 0.029
      },
      "objectArrayResortMs": "not run at this size (n^2 log n over 20 rounds)"
    }
  ]
}
```
