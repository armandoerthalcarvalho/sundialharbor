import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canStandAt,
  clampDt,
  computeReachableTiles,
  findNearestInteractable,
  isTileWalkable,
  movePlayerWithCollision,
} from './physics';
import {
  ENEMY_SPAWNS,
  FAR_ISOLATED_ISLAND_IDS,
  ISLAND_BY_ID,
  ISLANDS,
  LIGHTHOUSE_PEDESTAL,
  LONG_BRIDGE_MIDPOINT,
  LORE_NPC_IDS,
  NPCS,
  PLAYER_SPAWN_TILE,
  QUEST_ITEM_SPAWNS,
  SHELL_SPAWNS,
  TILE_SIZE,
  TOTAL_ISLANDS,
  WORLD_TILES,
} from './worldData';
import { isNavigableWaterTile } from './transit';

test('clampDt prevents large frame jumps and negative values', () => {
  assert.equal(clampDt(0.016), 0.016);
  assert.equal(clampDt(0.5), 0.05);
  assert.equal(clampDt(-1), 0);
  assert.equal(clampDt(Number.NaN), 0);
});

test('archipelago has 16 irregular islands with Sundial Isle first (1 central, 3 bridged, 6 outer, 6 far isolated)', () => {
  assert.equal(ISLANDS.length, TOTAL_ISLANDS);
  assert.equal(TOTAL_ISLANDS, 16);
  assert.equal(ISLANDS[0].id, 'central', 'Sundial Isle must always be first in ISLANDS');
  assert.equal(ISLANDS.filter((i) => i.isCentral).length, 1);
  assert.equal(ISLANDS.filter((i) => !i.isCentral && i.hasBridge).length, 3);
  assert.equal(ISLANDS.filter((i) => i.isFarIsolated).length, 6);
  assert.equal(FAR_ISOLATED_ISLAND_IDS.length, 6);
  assert.equal(LORE_NPC_IDS.length, 6);

  const centralReach = computeReachableTiles(PLAYER_SPAWN_TILE.x, PLAYER_SPAWN_TILE.y);
  assert.ok(centralReach.size > 400);

  for (const isl of ISLANDS) {
    const key = `${isl.arrivalTile.x},${isl.arrivalTile.y}`;
    if (isl.isCentral || isl.hasBridge) {
      assert.equal(
        centralReach.has(key),
        true,
        `Bridged/Central island ${isl.name} arrival (${key}) must be reachable on foot from spawn`
      );
    } else {
      assert.equal(
        centralReach.has(key),
        false,
        `Outer/Isolated island ${isl.name} arrival (${key}) must be separated from Sundial Isle by sea`
      );
    }
  }
});

test('extremely long 65-tile Great Southern Causeway links Lantern’s Edge and Horizon End on foot while isolated from central', () => {
  const west = ISLAND_BY_ID.cinder_atoll;
  const east = ISLAND_BY_ID.eclipse_citadel;
  assert.equal(west.isFarIsolated, true);
  assert.equal(east.isFarIsolated, true);

  // Verify the ocean causeway span has >= 65 consecutive bridge tiles along y=109..110
  let bridgeSpan = 0;
  for (let x = 66; x <= 134; x++) {
    if (WORLD_TILES[109][x] === 'bridge' && WORLD_TILES[110][x] === 'bridge') {
      bridgeSpan++;
    }
  }
  assert.ok(
    bridgeSpan >= 65,
    `Expected Great Southern Causeway to be at least 65 tiles long (got ${bridgeSpan})`
  );

  const westReach = computeReachableTiles(west.arrivalTile.x, west.arrivalTile.y);
  assert.equal(
    westReach.has(`${east.arrivalTile.x},${east.arrivalTile.y}`),
    true,
    'Lantern’s Edge and Horizon End must be walkable across the 65-tile Great Southern Causeway'
  );
  assert.equal(
    westReach.has(`${PLAYER_SPAWN_TILE.x},${PLAYER_SPAWN_TILE.y}`),
    false,
    'Far southern linked islands must NOT be reachable on foot from central Sundial Isle'
  );

  // Midpoint lookout and Bridge-Poet Bram must be reachable along the causeway!
  const bram = NPCS.find((n) => n.id === 'bram')!;
  assert.equal(
    westReach.has(`${bram.x},${bram.y}`),
    true,
    `Bridge-Poet Bram at (${bram.x},${bram.y}) must be reachable on the causeway midpoint`
  );
  const midX = Math.floor((LONG_BRIDGE_MIDPOINT.x1 + LONG_BRIDGE_MIDPOINT.x2) / 2);
  assert.equal(westReach.has(`${midX},109`), true);
});

test('islands have organic unpredictable shapes and varied sizes (non-rectangular)', () => {
  const tileCounts: number[] = [];
  let nonRectCount = 0;

  for (const isl of ISLANDS) {
    const b = isl.bounds;
    let count = 0;
    for (let ty = b.y1; ty <= b.y2; ty++) {
      for (let tx = b.x1; tx <= b.x2; tx++) {
        const t = WORLD_TILES[ty][tx];
        if (t !== 'deep_water' && t !== 'shallow_water') {
          count++;
        }
      }
    }

    assert.ok(count >= 45, `${isl.name} must have substantial land area (got ${count} tiles)`);
    tileCounts.push(count);
    const bboxArea = (b.x2 - b.x1 + 1) * (b.y2 - b.y1 + 1);
    const fillRatio = count / bboxArea;
    if (fillRatio < 0.88) nonRectCount++;
  }

  assert.ok(
    nonRectCount >= 14,
    `Expected at least 14 of 16 islands to have non-rectangular organic coastlines (got ${nonRectCount})`
  );
  const minSize = Math.min(...tileCounts);
  const maxSize = Math.max(...tileCounts);
  assert.ok(
    maxSize / minSize >= 2.2,
    `Expected wide variation in island sizes (min=${minSize}, max=${maxSize})`
  );
});

test('every island is internally walkable & connects its dock, water berth, helipad, NPCs, shells, quest items, and enemies', () => {
  for (const isl of ISLANDS) {
    assert.equal(
      isTileWalkable(isl.arrivalTile.x, isl.arrivalTile.y),
      true,
      `${isl.name} arrival tile must be walkable`
    );
    assert.equal(
      isNavigableWaterTile(isl.waterBerthTile.x, isl.waterBerthTile.y),
      true,
      `${isl.name} waterBerthTile (${isl.waterBerthTile.x},${isl.waterBerthTile.y}) must be navigable water`
    );

    const islandReach = computeReachableTiles(isl.arrivalTile.x, isl.arrivalTile.y);
    assert.equal(
      islandReach.has(`${isl.dockTile.x},${isl.dockTile.y}`),
      true,
      `${isl.name} dock must be connected to arrival`
    );
    assert.equal(
      islandReach.has(`${isl.helipadTile.x},${isl.helipadTile.y}`),
      true,
      `${isl.name} helipad must be connected to arrival`
    );

    for (const npc of NPCS.filter((n) => n.islandId === isl.id)) {
      assert.equal(
        islandReach.has(`${npc.x},${npc.y}`),
        true,
        `NPC ${npc.name} on ${isl.name} at (${npc.x},${npc.y}) must be walkable and reachable`
      );
    }
    for (const sh of SHELL_SPAWNS.filter((s) => s.islandId === isl.id)) {
      assert.equal(
        islandReach.has(`${sh.x},${sh.y}`),
        true,
        `Shell ${sh.id} on ${isl.name} at (${sh.x},${sh.y}) must be walkable and reachable`
      );
    }
    for (const qi of QUEST_ITEM_SPAWNS.filter((q) => q.islandId === isl.id)) {
      assert.equal(
        islandReach.has(`${qi.x},${qi.y}`),
        true,
        `Quest item ${qi.id} on ${isl.name} at (${qi.x},${qi.y}) must be walkable and reachable`
      );
    }
    for (const en of ENEMY_SPAWNS.filter((e) => e.islandId === isl.id)) {
      assert.equal(
        islandReach.has(`${en.x},${en.y}`),
        true,
        `Enemy ${en.id} on ${isl.name} at (${en.x},${en.y}) must be walkable and reachable`
      );
    }
  }

  // Verify Lighthouse Pedestal accessible on Central Isle
  const centralReach = computeReachableTiles(PLAYER_SPAWN_TILE.x, PLAYER_SPAWN_TILE.y);
  const px = Math.floor(LIGHTHOUSE_PEDESTAL.x);
  const py = Math.floor(LIGHTHOUSE_PEDESTAL.y);
  assert.equal(
    centralReach.has(`${px},${py}`) || centralReach.has(`${px},${py + 1}`),
    true,
    'Lighthouse pedestal must be reachable on Sundial Isle'
  );
});

test('movement blocks water tiles and detects NPCs, ferry docks, and helipads', () => {
  const startX = (PLAYER_SPAWN_TILE.x + 0.5) * TILE_SIZE;
  const startY = (PLAYER_SPAWN_TILE.y + 0.5) * TILE_SIZE;
  const moved = movePlayerWithCollision(startX, startY, 12, 0);
  assert.equal(moved.x, startX + 12);
  assert.equal(canStandAt(12, 12), false);

  const orin = NPCS.find((n) => n.id === 'orin')!;
  const nearOrin = findNearestInteractable((orin.x + 0.5) * TILE_SIZE, (orin.y + 1.5) * TILE_SIZE);
  assert.equal(nearOrin?.kind, 'npc');
  assert.equal(nearOrin?.id, 'orin');

  const central = ISLANDS.find((i) => i.id === 'central')!;
  const nearDock = findNearestInteractable(
    (central.dockTile.x + 0.5) * TILE_SIZE,
    (central.dockTile.y - 0.5) * TILE_SIZE
  );
  assert.equal(nearDock?.kind, 'ferry_dock');

  const nearHeli = findNearestInteractable(
    (central.helipadTile.x + 1) * TILE_SIZE,
    (central.helipadTile.y + 1) * TILE_SIZE
  );
  assert.equal(nearHeli?.kind, 'helipad');
});
