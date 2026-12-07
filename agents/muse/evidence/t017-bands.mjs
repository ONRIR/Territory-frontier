/**
 * T-017: the y-band each region occupies at the three sizes the owner named, the gap between consecutive regions,
 * and the drawn map's own extent against the rect the layout gave it.
 *
 * Run from the repository root: `node agents/muse/evidence/t017-bands.mjs`. It reads the same three calls the
 * screen makes - `fitCamera` -> `fittedMapRect` -> `layoutHud` - and the drawing itself, so a band of page
 * background between two regions is a number here rather than an impression from a screenshot.
 */

import { fitCamera } from '../../../src/render/camera.mjs';
import { fittedMapRect, layoutHud } from '../../../src/ui/layout.mjs';
import { DEMO, demoState, demoScreen } from '../../../src/ui/screen.mjs';

const SIZES = [{ width: 844, height: 390 }, { width: 393, height: 852 }, { width: 360, height: 800 }];

for (const viewport of SIZES) {
  const state = demoState();
  const camera = fitCamera(state.map, viewport, DEMO.padding);
  const mapRect = fittedMapRect({ map: state.map, camera, viewport });
  const hud = layoutHud({ viewport, rows: 2, mapRect });
  const panels = hud.panels;
  console.log(`\n== ${viewport.width}x${viewport.height}`);
  console.log(`   map rect        x=${mapRect.x.toFixed(1)} y=${mapRect.y.toFixed(1)} w=${mapRect.w.toFixed(1)} h=${mapRect.h.toFixed(1)} bottom=${(mapRect.y + mapRect.h).toFixed(1)}`);
  console.log(`   map share       ${(((mapRect.w * mapRect.h) / (viewport.width * viewport.height)) * 100).toFixed(2)}% of the viewport`);

  const regions = Object.entries(panels)
    .map(([name, box]) => ({ name, top: box.y, bottom: box.y + box.h }))
    .sort((a, b) => a.top - b.top);

  // D-006: the map's own band, and the padding the map is centred inside it with. Reported in the same
  // counted terms as everything else here, so a frame that fails to absorb the slack shows up as a number.
  if (hud.mapFrame) {
    const frame = hud.mapFrame;
    const drawn = {
      x: mapRect.x + hud.mapOffset.x,
      y: mapRect.y + hud.mapOffset.y,
      w: mapRect.w,
      h: mapRect.h,
    };
    console.log(`   map frame       x=${frame.x.toFixed(1)} y=${frame.y.toFixed(1)} w=${frame.w.toFixed(1)} h=${frame.h.toFixed(1)} bottom=${(frame.y + frame.h).toFixed(1)}`);
    console.log(`   map drawn       x=${drawn.x.toFixed(1)} y=${drawn.y.toFixed(1)} w=${drawn.w.toFixed(1)} h=${drawn.h.toFixed(1)} bottom=${(drawn.y + drawn.h).toFixed(1)}`);
    console.log(`   frame padding   left ${(drawn.x - frame.x).toFixed(1)}  right ${((frame.x + frame.w) - (drawn.x + drawn.w)).toFixed(1)}  top ${(drawn.y - frame.y).toFixed(1)}  bottom ${((frame.y + frame.h) - (drawn.y + drawn.h)).toFixed(1)}`);
  }
  for (const region of regions) {
    console.log(`   ${region.name.padEnd(12)} y ${region.top.toFixed(0)}..${region.bottom.toFixed(0)}  h ${(region.bottom - region.top).toFixed(0)}`);
  }

  // The vertical bands of page background: every stretch of the viewport no region covers, the map included.
  const covered = [...regions, { name: 'map', top: mapRect.y, bottom: mapRect.y + mapRect.h }]
    .sort((a, b) => a.top - b.top);
  let cursor = 0;
  for (const region of covered) {
    if (region.top - cursor > 1) console.log(`   BACKGROUND      y ${cursor.toFixed(0)}..${region.top.toFixed(0)}  ${(region.top - cursor).toFixed(0)}px before ${region.name}`);
    cursor = Math.max(cursor, region.bottom);
  }
  if (viewport.height - cursor > 1) console.log(`   BACKGROUND      y ${cursor.toFixed(0)}..${viewport.height}  ${(viewport.height - cursor).toFixed(0)}px at the bottom`);

  // The drawn map's own extent, so "clipped" is measured rather than read off a screenshot.
  const { svg } = demoScreen({ state, viewport });
  const ys = [];
  let polygons = 0;
  for (const match of svg.matchAll(/<polygon[^>]*points="([^"]+)"/g)) {
    polygons += 1;
    for (const pair of match[1].trim().split(/\s+/)) ys.push(Number(pair.split(',')[1]));
  }
  // The scene is moved by the layout's offset, so the polygons carry the fit's coordinates and are DRAWN at the
  // offset ones. Compared against where the map is actually drawn, not against the fit.
  const drawnTop = mapRect.y + hud.mapOffset.y;
  console.log(`   drawn map       ${polygons} polygons, y ${(Math.min(...ys) + hud.mapOffset.y).toFixed(1)}..${(Math.max(...ys) + hud.mapOffset.y).toFixed(1)} (drawn rect ${drawnTop.toFixed(1)}..${(drawnTop + mapRect.h).toFixed(1)})`);
  console.log(`   clip paths      ${(svg.match(/clipPath|clip-path/g) ?? []).length} in the drawing`);
}
