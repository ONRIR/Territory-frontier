#!/usr/bin/env bash
# T-025's A9 render pass. It redraws the seven pictures the completion report names, so they can be regenerated
# rather than trusted.
#
#   bash loop/tasks/T-025-the-resource-bar/evidence/a9-renders.sh
#
# It builds the page the owner opens (`node demo/build.mjs`) and screenshots it in a real headless browser at the two
# sizes A9 names, at device scale 2, into this directory. The page is screenshotted from its built file with `file://`,
# the way the owner opens it from a phone's file manager: nothing is fetched, so a render that needs a server fails
# here rather than passing quietly.
#
# The crops are cut from the same screenshot the full shot was made from, at boxes `src/ui/layout.mjs` returns for that
# viewport, doubled for the device scale and enlarged with point filtering so a pixel stays a pixel. They are the strip
# and the rail, which are where A9's "without crowding" and A-107's label floor live; the card and its army row are in
# the full shot, because the portrait arrangement places the card where `panels.card` does not name it and a crop cut
# from a box the drawing does not use would be a picture of the wrong thing.
#
# The pictures carry the palette, so they have to say the palette is provisional (A12). The caption goes below the
# screenshot and the game's own pixels are not touched: the page is captured exactly as the owner opens it, and the
# caption is appended to the file afterwards, so nothing here can move a drawn pixel.
set -eu
ROOT="$(cd "$(dirname "$0")/../../../../" && pwd)"
OUT="$ROOT/loop/tasks/T-025-the-resource-bar/evidence"
CHROME="${CHROME:-google-chrome}"
CAPTION="palette provisional - the owner's open decision, not the final colours"

mkdir -p "$OUT"
cd "$ROOT"
node demo/build.mjs

# The boxes the crops are cut at, from the layout the page itself draws with, already doubled for device scale 2.
boxes() {
  node --input-type=module -e "
    import { layoutHud } from './src/ui/layout.mjs';
    import { RESOURCE_ROWS } from './src/ui/snapshot.mjs';
    const { panels } = layoutHud({ viewport: { width: $1, height: $2 }, resources: RESOURCE_ROWS });
    for (const name of ['strip', 'rail']) {
      const b = panels[name];
      console.log([name, Math.round(b.x * 2), Math.round(b.y * 2), Math.round(b.w * 2), Math.round(b.h * 2)].join(' '));
    }
  "
}

for size in 844x390 393x852; do
  w="${size%x*}"; h="${size#*x}"
  raw="$(mktemp --suffix=.png)"
  shot="$OUT/shot-${size}.png"
  "$CHROME" --headless=new --disable-gpu --no-sandbox --hide-scrollbars \
    --window-size="${w},${h}" --force-device-scale-factor=2 \
    --screenshot="$raw" \
    "file://$ROOT/demo/index.html" >/dev/null 2>&1

  # The crops first, from the untouched screenshot, so no caption can reach them. Point filtering, so a pixel stays
  # a pixel: an interpolated enlargement is what made an earlier round's anti-aliasing artefact look like a defect.
  while read -r name x y cw ch; do
    case "$name" in
      strip) scale=150 ;;
      rail) scale=400 ;;
    esac
    magick "$raw" -crop "${cw}x${ch}+${x}+${y}" +repage -filter point -resize "${scale}%" "$OUT/${name}-${size}.png"
  done < <(boxes "$w" "$h")

  # The full shot, with the palette line under it. `caption:` wraps to the picture's own width, so the label cannot
  # run off the edge at either size. -depth 8: the screenshot is 8 bits a channel, and the caption must not quietly
  # promote the file to 16.
  px="$(identify -format "%w" "$raw")"
  band="$(mktemp --suffix=.png)"
  magick -background '#0b1015' -fill '#cfd8e3' -font DejaVu-Sans -pointsize 26 -size "${px}x" \
    caption:"T-025 ${size} at scale 2 - the nine-row bar, the rail and the card - ${CAPTION}" "$band"
  magick "$raw" "$band" -append -depth 8 "$shot"

  rm -f "$raw" "$band"
done

for f in shot-844x390 shot-393x852 strip-844x390 strip-393x852 rail-844x390 rail-393x852; do
  printf '%s %s\n' "$f.png" "$(identify -format '%wx%h' "$OUT/$f.png" 2>/dev/null || echo '?')"
done
