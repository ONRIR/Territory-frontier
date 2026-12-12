# T-031 build probe - what the front adds to a tick (five runs)

Script: loop/tasks/T-031-the-expansion-front/evidence/front-build-probe.mjs
Command: node loop/tasks/T-031-the-expansion-front/evidence/front-build-probe.mjs (from the worktree root)

```json
{
  "script": "loop/tasks/T-031-the-expansion-front/evidence/front-build-probe.mjs",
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
  "matchesPerRun": 20,
  "results": [
    {
      "run": 1,
      "front on": {
        "variant": "front on",
        "samples": 900,
        "p50": 0.3916,
        "p95": 1.1074,
        "worst": 4.09,
        "ownedAtEnd": 400
      },
      "front off": {
        "variant": "front off",
        "samples": 1200,
        "p50": 0.0027,
        "p95": 0.0041,
        "worst": 1.1283,
        "ownedAtEnd": 1
      },
      "no orders": {
        "variant": "no orders",
        "samples": 1200,
        "p50": 0.0009,
        "p95": 0.0011,
        "worst": 0.3856,
        "ownedAtEnd": 1
      }
    },
    {
      "run": 2,
      "front on": {
        "variant": "front on",
        "samples": 900,
        "p50": 0.339,
        "p95": 0.5733,
        "worst": 5.5959,
        "ownedAtEnd": 400
      },
      "front off": {
        "variant": "front off",
        "samples": 1200,
        "p50": 0.0013,
        "p95": 0.0019,
        "worst": 2.5055,
        "ownedAtEnd": 1
      },
      "no orders": {
        "variant": "no orders",
        "samples": 1200,
        "p50": 0.0007,
        "p95": 0.0009,
        "worst": 0.1211,
        "ownedAtEnd": 1
      }
    },
    {
      "run": 3,
      "front on": {
        "variant": "front on",
        "samples": 900,
        "p50": 0.3217,
        "p95": 0.5272,
        "worst": 2.6427,
        "ownedAtEnd": 400
      },
      "front off": {
        "variant": "front off",
        "samples": 1200,
        "p50": 0.0011,
        "p95": 0.0012,
        "worst": 0.1735,
        "ownedAtEnd": 1
      },
      "no orders": {
        "variant": "no orders",
        "samples": 1200,
        "p50": 0.0002,
        "p95": 0.0003,
        "worst": 0.0487,
        "ownedAtEnd": 1
      }
    },
    {
      "run": 4,
      "front on": {
        "variant": "front on",
        "samples": 900,
        "p50": 0.3207,
        "p95": 0.5541,
        "worst": 3.358,
        "ownedAtEnd": 400
      },
      "front off": {
        "variant": "front off",
        "samples": 1200,
        "p50": 0.0012,
        "p95": 0.0013,
        "worst": 0.222,
        "ownedAtEnd": 1
      },
      "no orders": {
        "variant": "no orders",
        "samples": 1200,
        "p50": 0.0002,
        "p95": 0.0003,
        "worst": 0.1098,
        "ownedAtEnd": 1
      }
    },
    {
      "run": 5,
      "front on": {
        "variant": "front on",
        "samples": 900,
        "p50": 0.3269,
        "p95": 0.5533,
        "worst": 4.561,
        "ownedAtEnd": 400
      },
      "front off": {
        "variant": "front off",
        "samples": 1200,
        "p50": 0.0011,
        "p95": 0.0013,
        "worst": 0.7331,
        "ownedAtEnd": 1
      },
      "no orders": {
        "variant": "no orders",
        "samples": 1200,
        "p50": 0.0001,
        "p95": 0.0003,
        "worst": 0.0612,
        "ownedAtEnd": 1
      }
    }
  ],
  "across": {
    "front on": {
      "p95": {
        "values": [
          1.1074,
          0.5733,
          0.5272,
          0.5541,
          0.5533
        ],
        "median": 0.5541
      },
      "worst": {
        "values": [
          4.09,
          5.5959,
          2.6427,
          3.358,
          4.561
        ],
        "min": 2.6427,
        "max": 5.5959
      }
    },
    "front off": {
      "p95": {
        "values": [
          0.0041,
          0.0019,
          0.0012,
          0.0013,
          0.0013
        ],
        "median": 0.0013
      },
      "worst": {
        "values": [
          1.1283,
          2.5055,
          0.1735,
          0.222,
          0.7331
        ],
        "min": 0.1735,
        "max": 2.5055
      }
    },
    "no orders": {
      "p95": {
        "values": [
          0.0011,
          0.0009,
          0.0003,
          0.0003,
          0.0003
        ],
        "median": 0.0003
      },
      "worst": {
        "values": [
          0.3856,
          0.1211,
          0.0487,
          0.1098,
          0.0612
        ],
        "min": 0.0487,
        "max": 0.3856
      }
    }
  }
}
```
