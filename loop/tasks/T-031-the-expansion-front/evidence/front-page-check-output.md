# T-031 A6 page check - demo/front.html run in headless Chrome on this box

Script: loop/tasks/T-031-the-expansion-front/evidence/front-page-check.mjs
Date: 2026-12-10. Device: hostname modal, Linux 7.3.4, Google Chrome 157.0.8103.78 , 1 vCPU. This is a desktop Chrome in a
container. It shows the page runs offline from a file, drives the front, and prints the two figures apart. It is NOT his phone, and
none of these figures is a phone figure. Each is one run, so no p95 here stands for the device; the windows are 2 s and 39 s long.

## 24x18, a tick every 100 ms (window 844x390)
Command: node loop/tasks/T-031-the-expansion-front/evidence/front-page-check.mjs "file://<worktree>/demo/front.html?every=100" 6500 /downloads/front-small-done.png
```text
FRONT 24x18 432 hexes, tick 100 ms
run 4.5 s, own 400/400 DONE
SIMULATION ms: advance only
  first p95 5.10  worst 5.10  (20 ticks, 2 s)
  last  p95 2.90  worst 2.90  (18 ticks, 2 s)
DRAWING ms: svg + layout, no paint
  first p95 33.00  worst 33.00  (20 ticks, 2 s)
  last  p95 43.50  worst 43.50  (18 ticks, 2 s)
HEXES/s  first 96.45  last 80.05
{"done":true,"ticks":38}
```

## 72x54 (3,888 hexes), a tick every 100 ms (window 844x390)
Command: node loop/tasks/T-031-the-expansion-front/evidence/front-page-check.mjs "file://<worktree>/demo/front.html?size=3888&every=100" 85000 /downloads/front-large-done.png
```text
FRONT 72x54 3888 hexes, tick 100 ms
run 78.5 s, own 3629/3631 DONE
SIMULATION ms: advance only
  first p95 6.50  worst 14.20  (180 ticks, 39 s)
  last  p95 10.30  worst 27.50  (149 ticks, 39 s)
DRAWING ms: svg + layout, no paint
  first p95 153.70  worst 177.10  (180 ticks, 39 s)
  last  p95 217.70  worst 522.50  (149 ticks, 39 s)
HEXES/s  first 51.44  last 41.04
{"done":true,"ticks":329}
```
