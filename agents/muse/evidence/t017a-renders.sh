#!/usr/bin/env bash
# T-017a's render pass, ready to run the moment the plan is approved.
#
#   bash agents/muse/evidence/t017a-renders.sh before
#   bash agents/muse/evidence/t017a-renders.sh after
#
# It builds the page the owner opens (`node demo/build.mjs`) and screenshots it in a real headless browser at the
# three sizes A5 names, at device scale 2, into /downloads/t017a/. The label only names the files, so the same
# command produces the "before" set on today's tree and the "after" set once the merged border lands, and the two
# can be opened side by side.
#
# The page is screenshotted from its built file with `file://`, the way the owner opens it from a phone's file
# manager: nothing is fetched, so a render that needs a server would fail here rather than pass quietly.
set -eu
LABEL="${1:-after}"
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
# O-9: the pictures live in the tree, named for the task and the size, so a reader of the record can open the
# same file the owner judged instead of taking a claim on trust. Copy the delivery set out of here.
OUT="$ROOT/agents/muse/evidence"
CHROME="${CHROME:-google-chrome}"

mkdir -p "$OUT"
cd "$ROOT"
node demo/build.mjs

for size in 393x852 360x800 844x390; do
  w="${size%x*}"; h="${size#*x}"
  "$CHROME" --headless --disable-gpu --no-sandbox --hide-scrollbars \
    --window-size="${w},${h}" --force-device-scale-factor=2 \
    --screenshot="$OUT/t017a-${LABEL}-${size}.png" \
    "file://$ROOT/demo/index.html" >/dev/null 2>&1
  echo "$OUT/t017a-${LABEL}-${size}.png $(identify -format "%wx%h" "$OUT/t017a-${LABEL}-${size}.png" 2>/dev/null || echo '?')"
done
