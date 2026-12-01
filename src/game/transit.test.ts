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
import { FAR_ISOLATED_ISLAND_IDS, ISLANDS, TILE_SIZE } from './worldData';
import { applyTransitArrival, applyTransitDeparture, createDefaultSave } from './storage';

test('boat A* routes stay strictly over navigable open water for all 15 non-central islands without clipping land or bridges', () => {
  const destinations = ISLANDS.filter((i) => !i.isCentral);
  assert.equal(destinations.length, 15);
  for (const dest of destinations) {
    const waypoints = computeBoatWaypoints('central', dest.id);
    assert.ok(
      waypoints.length >= 2,
      `Expected valid water route from central to ${dest.name}`
    );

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

test('helicopter movement is dramatically faster than boat movement across outer and all 6 far isolated islands', () => {
  assert.ok(
    HELI_SPEED_PX >= BOAT_SPEED_PX * 3.2,
    `Helicopter speed (${HELI_SPEED_PX}) must be > 3.2x boat speed (${BOAT_SPEED_PX})`
  );

  for (const destId of ['botanical', 'observatory', 'tideforge', 'coral'] as const) {
    const boat = estimateTransitMetrics('central', destId, 'boat');
    const heli = estimateTransitMetrics('central', destId, 'helicopter');
    assert.ok(
      boat.durationSec > heli.durationSec * 1.9,
      `Expected helicopter (${heli.durationSec}s) to be >1.9x faster than boat (${boat.durationSec}s) to ${destId}`
    );
  }

  for (const farId of FAR_ISOLATED_ISLAND_IDS) {
    const boat = estimateTransitMetrics('central', farId, 'boat');
    const heli = estimateTransitMetrics('central', farId, 'helicopter');
    assert.ok(
      boat.durationSec >= 7,
      `Far isolated island ${farId} boat trip should be a noticeable sea voyage (got ${boat.durationSec}s)`
    );
    assert.ok(
      boat.durationSec > heli.durationSec * 2.0,
      `Helicopter (${heli.durationSec}s) must be >2.0x faster than boat (${boat.durationSec}s) to far island ${farId}`
    );
  }
});

test('real-time transit animates progressively through boarding, cruising, and landing without instant teleport', () => {
  const heli = createActiveTransit('central', 'eclipse_citadel', 'helicopter');
  const startX = heli.x;
  const startY = heli.y;

  const step1 = stepActiveTransit(heli, 0.1);
  assert.equal(step1.arrived, false);
  assert.equal(step1.snapshot.phase, 'boarding');
  assert.ok(heli.altitude > 0 && heli.altitude < 1);

  const stepMid = stepActiveTransit(heli, heli.totalDurationSec * 0.45);
  assert.equal(stepMid.arrived, false);
  assert.equal(stepMid.snapshot.phase, 'cruising');
  assert.equal(heli.altitude, 1);
  const movedDist = Math.hypot(heli.x - startX, heli.y - startY);
  assert.ok(movedDist > 100, 'Helicopter must visibly traverse world space during cruising');

  let arrived = false;
  let guard = 0;
  while (!arrived && guard < 400) {
    arrived = stepActiveTransit(heli, 0.05).arrived;
    guard++;
  }
  assert.equal(arrived, true, 'Transit must complete cleanly');
  assert.ok(heli.altitude < 0.05, 'Helicopter must descend back to ground on arrival');
});

test('split departure/arrival persistence charges shells on departure and increments mode trip counters on arrival', () => {
  const save = createDefaultSave();
  save.shells = 15;

  const dep = applyTransitDeparture(save, 'solstice_spire', 'helicopter');
  assert.equal(dep.allowed, true);
  assert.equal(dep.cost, 12);
  assert.equal(dep.next.shells, 3);
  assert.equal(dep.next.currentIsland, 'central');

  const arrived = applyTransitArrival(dep.next, 'solstice_spire', { x: 3000, y: 600 }, 'helicopter');
  assert.equal(arrived.currentIsland, 'solstice_spire');
  assert.equal(arrived.heliTripsCompleted, 1);
  assert.equal(arrived.boatTripsCompleted, 0);
  assert.ok(arrived.visitedIslands.includes('solstice_spire'));
  assert.equal(arrived.playerX, 3000);
});
