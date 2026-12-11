# T-031 build probe 2 - what the ownership.version() hook costs (O-4)

Script: loop/tasks/T-031-the-expansion-front/evidence/front-hook-probe.mjs
Command: node loop/tasks/T-031-the-expansion-front/evidence/front-hook-probe.mjs (from the worktree root)

```json
{
  "script": "loop/tasks/T-031-the-expansion-front/evidence/front-hook-probe.mjs",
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
  "tickP95ThresholdMs": {
    "tickP95": 2.927,
    "tenPercent": 0.2927
  },
  "walksPerCase": 2000,
  "runs": 5,
  "sizes": [
    {
      "ownedTiles": 50,
      "landTilesOnMap": 400,
      "runs": [
        {
          "empty": {
            "p95": 0.075,
            "worst": 2.3824
          },
          "full": {
            "p95": 0.0265,
            "worst": 0.4257
          }
        },
        {
          "empty": {
            "p95": 0.0368,
            "worst": 1.4574
          },
          "full": {
            "p95": 0.0243,
            "worst": 0.7747
          }
        },
        {
          "empty": {
            "p95": 0.0392,
            "worst": 2.3233
          },
          "full": {
            "p95": 0.0246,
            "worst": 0.0759
          }
        },
        {
          "empty": {
            "p95": 0.0365,
            "worst": 0.118
          },
          "full": {
            "p95": 0.025,
            "worst": 0.1118
          }
        },
        {
          "empty": {
            "p95": 0.0378,
            "worst": 0.1274
          },
          "full": {
            "p95": 0.0255,
            "worst": 0.0822
          }
        }
      ],
      "medianP95": {
        "empty": 0.0378,
        "full": 0.025
      },
      "worstRange": {
        "empty": [
          0.118,
          2.3824
        ],
        "full": [
          0.0759,
          0.7747
        ]
      }
    },
    {
      "ownedTiles": 200,
      "landTilesOnMap": 400,
      "runs": [
        {
          "empty": {
            "p95": 0.1843,
            "worst": 5.273
          },
          "full": {
            "p95": 0.1529,
            "worst": 4.1548
          }
        },
        {
          "empty": {
            "p95": 0.176,
            "worst": 0.2663
          },
          "full": {
            "p95": 0.1469,
            "worst": 0.1787
          }
        },
        {
          "empty": {
            "p95": 0.1794,
            "worst": 0.3715
          },
          "full": {
            "p95": 0.1459,
            "worst": 0.2281
          }
        },
        {
          "empty": {
            "p95": 0.1741,
            "worst": 0.2218
          },
          "full": {
            "p95": 0.1464,
            "worst": 0.1889
          }
        },
        {
          "empty": {
            "p95": 0.1732,
            "worst": 0.232
          },
          "full": {
            "p95": 0.1475,
            "worst": 0.2138
          }
        }
      ],
      "medianP95": {
        "empty": 0.176,
        "full": 0.1469
      },
      "worstRange": {
        "empty": [
          0.2218,
          5.273
        ],
        "full": [
          0.1787,
          4.1548
        ]
      }
    },
    {
      "ownedTiles": 400,
      "landTilesOnMap": 400,
      "runs": [
        {
          "empty": {
            "p95": 0.2812,
            "worst": 0.5314
          },
          "full": {
            "p95": 0.2716,
            "worst": 0.3389
          }
        },
        {
          "empty": {
            "p95": 0.2861,
            "worst": 0.4269
          },
          "full": {
            "p95": 0.2759,
            "worst": 1.0264
          }
        },
        {
          "empty": {
            "p95": 0.2824,
            "worst": 0.534
          },
          "full": {
            "p95": 0.2674,
            "worst": 0.5409
          }
        },
        {
          "empty": {
            "p95": 0.2814,
            "worst": 0.3687
          },
          "full": {
            "p95": 0.2612,
            "worst": 0.3229
          }
        },
        {
          "empty": {
            "p95": 0.2832,
            "worst": 1.0312
          },
          "full": {
            "p95": 0.2666,
            "worst": 4.0375
          }
        }
      ],
      "medianP95": {
        "empty": 0.2824,
        "full": 0.2674
      },
      "worstRange": {
        "empty": [
          0.3687,
          1.0312
        ],
        "full": [
          0.3229,
          4.0375
        ]
      }
    }
  ]
}
```
