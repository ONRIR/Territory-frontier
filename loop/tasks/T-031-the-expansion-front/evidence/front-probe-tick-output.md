# T-031 plan probe 1 - what a tick costs today (five runs)

Script: loop/tasks/T-031-the-expansion-front/evidence/front-probe-tick.mjs
Command: node loop/tasks/T-031-the-expansion-front/evidence/front-probe-tick.mjs (from the worktree root)
Date: 2026-12-10

```json
{
  "script": "loop/tasks/T-031-the-expansion-front/evidence/front-probe-tick.mjs",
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
  "runs": 5,
  "ticksPerRun": 300,
  "results": [
    {
      "run": 1,
      "noCommands": {
        "label": "no commands",
        "ticks": 300,
        "mapTiles": 432,
        "p50": 0.001,
        "p95": 0.005,
        "worst": 1.326,
        "men": 0,
        "owned": {
          "p1": 1,
          "p2": 1
        }
      },
      "aiOrders": {
        "label": "AI orders, both nations",
        "ticks": 300,
        "mapTiles": 432,
        "p50": 1.328,
        "p95": 5.422,
        "worst": 14.809,
        "men": 514,
        "owned": {
          "p1": 1,
          "p2": 399
        }
      }
    },
    {
      "run": 2,
      "noCommands": {
        "label": "no commands",
        "ticks": 300,
        "mapTiles": 432,
        "p50": 0.001,
        "p95": 0.001,
        "worst": 0.453,
        "men": 0,
        "owned": {
          "p1": 1,
          "p2": 1
        }
      },
      "aiOrders": {
        "label": "AI orders, both nations",
        "ticks": 300,
        "mapTiles": 432,
        "p50": 1.199,
        "p95": 2.927,
        "worst": 13.566,
        "men": 514,
        "owned": {
          "p1": 1,
          "p2": 399
        }
      }
    },
    {
      "run": 3,
      "noCommands": {
        "label": "no commands",
        "ticks": 300,
        "mapTiles": 432,
        "p50": 0.001,
        "p95": 0.001,
        "worst": 0.142,
        "men": 0,
        "owned": {
          "p1": 1,
          "p2": 1
        }
      },
      "aiOrders": {
        "label": "AI orders, both nations",
        "ticks": 300,
        "mapTiles": 432,
        "p50": 1.248,
        "p95": 2.693,
        "worst": 7.694,
        "men": 514,
        "owned": {
          "p1": 1,
          "p2": 399
        }
      }
    },
    {
      "run": 4,
      "noCommands": {
        "label": "no commands",
        "ticks": 300,
        "mapTiles": 432,
        "p50": 0,
        "p95": 0,
        "worst": 0.122,
        "men": 0,
        "owned": {
          "p1": 1,
          "p2": 1
        }
      },
      "aiOrders": {
        "label": "AI orders, both nations",
        "ticks": 300,
        "mapTiles": 432,
        "p50": 1.197,
        "p95": 3.03,
        "worst": 8.409,
        "men": 514,
        "owned": {
          "p1": 1,
          "p2": 399
        }
      }
    },
    {
      "run": 5,
      "noCommands": {
        "label": "no commands",
        "ticks": 300,
        "mapTiles": 432,
        "p50": 0,
        "p95": 0,
        "worst": 0.099,
        "men": 0,
        "owned": {
          "p1": 1,
          "p2": 1
        }
      },
      "aiOrders": {
        "label": "AI orders, both nations",
        "ticks": 300,
        "mapTiles": 432,
        "p50": 1.22,
        "p95": 2.671,
        "worst": 10.752,
        "men": 514,
        "owned": {
          "p1": 1,
          "p2": 399
        }
      }
    }
  ],
  "across": {
    "noCommands": {
      "p95": {
        "values": [
          0.005,
          0.001,
          0.001,
          0,
          0
        ],
        "median": 0.001
      },
      "worst": {
        "values": [
          1.326,
          0.453,
          0.142,
          0.122,
          0.099
        ],
        "min": 0.099,
        "max": 1.326
      }
    },
    "aiOrders": {
      "p95": {
        "values": [
          5.422,
          2.927,
          2.693,
          3.03,
          2.671
        ],
        "median": 2.927
      },
      "worst": {
        "values": [
          14.809,
          13.566,
          7.694,
          8.409,
          10.752
        ],
        "min": 7.694,
        "max": 14.809
      }
    }
  }
}
```
