import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOAT_SPEED_PX,
  computeBoatWaypoints,
  createActiveTransit,
  estimateTransitMetrics,
  HELI_SPEED_PX,
  isNavigableWaterTile,
  stepActiveTransit,
} from './transit';
import { ISLANDS, TILE_SIZE } from './worldData';
import { applyTransitArrival, applyTransitDeparture, createDefaultSave } from './storage';

test('boat A* routes stay strictly over navigable open water without clipping land or bridges', () => {
  const destinations = ISLANDS.filter((i) => !i.isCentral);
  for (const dest of destinations) {
    const waypoints = computeBoatWaypoints('central', dest.id);
    assert.ok(
      waypoints.length >= 2,
      `Expected valid water route from central to ${dest.name}`
    );

    // Sample densely along every segment to ensure zero land clipping
    for (let i = 0; i < waypoints.length - 1; i++) {
      const a = waypoints[i];
      const b = waypoints[i + 1];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const steps = Math.max(2, Math.ceil(dist / 8));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const wx = a.x + (b.x - a.x) * t;
        const wy = a.y + (b.y - a.y) * t;
        const tx = Math.floor(wx / TILE_SIZE);
        const ty = Math.floor(wy / TILE_SIZE);
        assert.equal(
          isNavigableWaterTile(tx, ty),
          true,
          `Boat route central->${dest.id} clipped non-water tile at (${tx},${ty})`
        );
      }
    }
  }
});

test('helicopter movement is dramatically faster than boat movement across outer and far isolated islands', () => {
  assert.ok(
    HELI_SPEED_PX >= BOAT_SPEED_PX * 3.2,
    `Helicopter speed (${HELI_SPEED_PX}) must be > 3.2x boat speed (${BOAT_SPEED_PX})`
  );

  // Every non-central island is faster by Helicopter; outer routes are ~2x-4x faster
  for (const destId of ['botanical', 'observatory', 'tideforge', 'coral'] as const) {
    const boat = estimateTransitMetrics('central', destId, 'boat');
    const heli = estimateTransitMetrics('central', destId, 'helicopter');
    assert.ok(
      boat.durationSec > heli.durationSec * 1.9,
      `Expected helicopter (${heli.durationSec}s) to be >1.9x faster than boat (${boat.durationSec}s) to ${destId}`
    );
  }
  const stormBoat = estimateTransitMetrics('central', 'stormwatch', 'boat');
  const stormHeli = estimateTransitMetrics('central', 'stormwatch', 'helicopter');
  assert.ok(
    stormBoat.durationSec > stormHeli.durationSec,
    `Helicopter (${stormHeli.durationSec}s) must still beat boat (${stormBoat.durationSec}s) even across the narrow south strait`
  );

  // Far isolated deep-sea islands must have significantly longer voyages and huge helicopter speedup
  for (const farId of ['driftwood_shoal', 'solstice_spire'] as const) {
    const boat = estimateTransitMetrics('central', farId, 'boat');
    const heli = estimateTransitMetrics('central', farId, 'helicopter');
    assert.ok(
      boat.durationSec >= 12,
      `Far isolated island ${farId} boat trip should be a real voyage (got ${boat.durationSec}s)`
    );
    assert.ok(
      boat.durationSec > heli.durationSec * 2.8,
      `Helicopter (${heli.durationSec}s) must be >2.8x faster than boat (${boat.durationSec}s) to far island ${farId}`
    );
  }
});

test('real-time transit animates progressively through boarding, cruising, and landing without instant teleport', () => {
  const heli = createActiveTransit('central', 'solstice_spire', 'helicopter');
  const startX = heli.x;
  const startY = heli.y;

  // After 0.1s still boarding/lifting off, NOT arrived
  const step1 = stepActiveTransit(heli, 0.1);
  assert.equal(step1.arrived, false);
  assert.equal(step1.snapshot.phase, 'boarding');
  assert.ok(heli.altitude > 0 && heli.altitude < 1);

  // Mid-flight: cruising at full altitude, position has moved partway
  const stepMid = stepActiveTransit(heli, heli.totalDurationSec * 0.45);
  assert.equal(stepMid.arrived, false);
  assert.equal(stepMid.snapshot.phase, 'cruising');
  assert.equal(heli.altitude, 1);
  const movedDist = Math.hypot(heli.x - startX, heli.y - startY);
  assert.ok(movedDist > 100, 'Helicopter must visibly traverse world space during cruising');

  // Step until arrival
  let arrived = false;
  let guard = 0;
  while (!arrived && guard < 400) {
    arrived = stepActiveTransit(heli, 0.05).arrived;
    guard++;
  }
  assert.equal(arrived, true, 'Transit must complete cleanly');
  assert.ok(heli.altitude < 0.05, 'Helicopter must descend back to ground on arrival');
});

test('split departure/arrival persistence charges shells on departure and commits island on arrival', () => {
  const save = createDefaultSave();
  save.shells = 15;

  const dep = applyTransitDeparture(save, 'solstice_spire', 'helicopter');
  assert.equal(dep.allowed, true);
  assert.equal(dep.cost, 12);
  assert.equal(dep.next.shells, 3);
  assert.equal(dep.next.currentIsland, 'central'); // Not arrived yet!

  const arrived = applyTransitArrival(dep.next, 'solstice_spire', { x: 2600, y: 240 });
  assert.equal(arrived.currentIsland, 'solstice_spire');
  assert.ok(arrived.visitedIslands.includes('solstice_spire'));
  assert.equal(arrived.playerX, 2600);
});
