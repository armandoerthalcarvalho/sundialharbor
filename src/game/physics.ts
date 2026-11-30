import { NearbyTarget, NpcDefinition, TileType, Vec2 } from './types';
import {
  ISLANDS,
  LIGHTHOUSE_PEDESTAL,
  MAP_HEIGHT,
  MAP_WIDTH,
  NPCS,
  SOLID_TILES,
  TILE_SIZE,
  WORLD_PROPS,
  WORLD_TILES,
} from './worldData';

// Scaled cleanly for 24x24 pixel-art tiles
export const PLAYER_HALF_W = 7;
export const PLAYER_HALF_H = 6;
export const PLAYER_BASE_SPEED = 122; // world pixels / sec (~5.1 tiles/s)
export const PLAYER_SWIFT_MULTIPLIER = 1.32;
export const INTERACT_RADIUS = 56; // world pixels (~2.3 tiles)
export const PICKUP_RADIUS = 20; // world pixels

export function clampDt(rawDt: number): number {
  if (!Number.isFinite(rawDt) || rawDt < 0) return 0;
  return Math.min(rawDt, 0.05);
}

export function getTileAt(tileX: number, tileY: number): TileType {
  if (tileX < 0 || tileY < 0 || tileX >= MAP_WIDTH || tileY >= MAP_HEIGHT) {
    return 'deep_water';
  }
  return WORLD_TILES[tileY][tileX];
}

export function isTileWalkable(tileX: number, tileY: number): boolean {
  const tile = getTileAt(tileX, tileY);
  return !SOLID_TILES.has(tile);
}

export function canStandAt(
  px: number,
  py: number,
  npcs: NpcDefinition[] = NPCS
): boolean {
  const minX = px - PLAYER_HALF_W;
  const maxX = px + PLAYER_HALF_W;
  const minY = py - PLAYER_HALF_H;
  const maxY = py + PLAYER_HALF_H;

  const startTx = Math.floor(minX / TILE_SIZE);
  const endTx = Math.floor(maxX / TILE_SIZE);
  const startTy = Math.floor(minY / TILE_SIZE);
  const endTy = Math.floor(maxY / TILE_SIZE);

  for (let ty = startTy; ty <= endTy; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      if (!isTileWalkable(tx, ty)) {
        return false;
      }
    }
  }

  for (const npc of npcs) {
    const nx = (npc.x + 0.5) * TILE_SIZE;
    const ny = (npc.y + 0.5) * TILE_SIZE;
    const dx = px - nx;
    const dy = py - ny;
    if (dx * dx + dy * dy < 15 * 15) {
      return false;
    }
  }

  return true;
}

export function movePlayerWithCollision(
  x: number,
  y: number,
  dx: number,
  dy: number,
  npcs: NpcDefinition[] = NPCS
): Vec2 {
  let nextX = x;
  let nextY = y;

  if (dx !== 0) {
    if (canStandAt(nextX + dx, nextY, npcs)) {
      nextX += dx;
    } else if (dy === 0) {
      for (const nudge of [-3, 3, -6, 6]) {
        if (canStandAt(nextX + dx, nextY + nudge, npcs)) {
          nextX += dx;
          nextY += Math.sign(nudge) * Math.min(Math.abs(dx), Math.abs(nudge));
          break;
        }
      }
    }
  }

  if (dy !== 0) {
    if (canStandAt(nextX, nextY + dy, npcs)) {
      nextY += dy;
    } else if (dx === 0) {
      for (const nudge of [-3, 3, -6, 6]) {
        if (canStandAt(nextX + nudge, nextY + dy, npcs)) {
          nextY += dy;
          nextX += Math.sign(nudge) * Math.min(Math.abs(dy), Math.abs(nudge));
          break;
        }
      }
    }
  }

  return { x: nextX, y: nextY };
}

export function findNearestInteractable(
  px: number,
  py: number,
  npcs: NpcDefinition[] = NPCS
): NearbyTarget | null {
  let best: NearbyTarget | null = null;
  let bestDistSq = INTERACT_RADIUS * INTERACT_RADIUS;

  for (const npc of npcs) {
    const nx = (npc.x + 0.5) * TILE_SIZE;
    const ny = (npc.y + 0.5) * TILE_SIZE;
    const distSq = (px - nx) ** 2 + (py - ny) ** 2;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      best = {
        kind: 'npc',
        id: npc.id,
        label: `Talk to ${npc.name}`,
        x: nx,
        y: ny,
        islandId: npc.islandId,
      };
    }
  }

  const lx = LIGHTHOUSE_PEDESTAL.x * TILE_SIZE;
  const ly = LIGHTHOUSE_PEDESTAL.y * TILE_SIZE;
  const lDistSq = (px - lx) ** 2 + (py - ly) ** 2;
  if (lDistSq < bestDistSq) {
    bestDistSq = lDistSq;
    best = {
      kind: 'lighthouse',
      id: 'lighthouse_pedestal',
      label: 'Inspect Lighthouse Pedestal',
      x: lx,
      y: ly,
      islandId: 'central',
    };
  }

  // Ferry docks & Helipads on all 10 islands
  for (const isl of ISLANDS) {
    const fx = (isl.dockTile.x + 0.5) * TILE_SIZE;
    const fy = (isl.dockTile.y + 0.5) * TILE_SIZE;
    const fDistSq = (px - fx) ** 2 + (py - fy) ** 2;
    if (fDistSq < bestDistSq) {
      bestDistSq = fDistSq;
      best = {
        kind: 'ferry_dock',
        id: `ferry_${isl.id}`,
        label: `Board Ferry Boat (${isl.name})`,
        x: fx,
        y: fy,
        islandId: isl.id,
      };
    }

    const hx = (isl.helipadTile.x + 1) * TILE_SIZE;
    const hy = (isl.helipadTile.y + 1) * TILE_SIZE;
    const hDistSq = (px - hx) ** 2 + (py - hy) ** 2;
    if (hDistSq < bestDistSq) {
      bestDistSq = hDistSq;
      best = {
        kind: 'helipad',
        id: `heli_${isl.id}`,
        label: `Charter Sky-Chopper (12 Shells)`,
        x: hx,
        y: hy,
        islandId: isl.id,
      };
    }
  }

  for (const prop of WORLD_PROPS) {
    if (prop.kind === 'signpost') {
      const sx = (prop.x + 0.5) * TILE_SIZE;
      const sy = (prop.y + 0.5) * TILE_SIZE;
      const sDistSq = (px - sx) ** 2 + (py - sy) ** 2;
      if (sDistSq < bestDistSq) {
        bestDistSq = sDistSq;
        best = {
          kind: 'signpost',
          id: 'harbor_signpost',
          label: 'Read Archipelago Signpost',
          x: sx,
          y: sy,
        };
      }
    }
  }

  return best;
}

// Flood-fill BFS helper used by tests to verify island connectivity and ocean separation
export function computeReachableTiles(startX: number, startY: number): Set<string> {
  const visited = new Set<string>();
  if (!isTileWalkable(startX, startY)) return visited;
  const queue: [number, number][] = [[startX, startY]];
  visited.add(`${startX},${startY}`);
  const dirs: [number, number][] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (queue.length > 0) {
    const [cx, cy] = queue.shift()!;
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      const key = `${nx},${ny}`;
      if (!visited.has(key) && isTileWalkable(nx, ny)) {
        visited.add(key);
        queue.push([nx, ny]);
      }
    }
  }
  return visited;
}
