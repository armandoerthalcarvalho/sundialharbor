import { IslandId, TransitMode, TransitProgressSnapshot, Vec2 } from './types';
import {
  ISLAND_BY_ID,
  MAP_HEIGHT,
  MAP_WIDTH,
  TILE_SIZE,
  WORLD_TILES,
} from './worldData';

// Boat sails steadily across open sea; Sky-Chopper flies ~4.6x faster straight over land & water!
export const BOAT_SPEED_PX = 96;
export const HELI_SPEED_PX = 440;

export const BOAT_BOARD_SEC = 0.35;
export const BOAT_DOCK_SEC = 0.35;
export const HELI_TAKEOFF_SEC = 0.35;
export const HELI_LAND_SEC = 0.35;

export interface ActiveTransit {
  mode: TransitMode;
  fromIslandId: IslandId;
  toIslandId: IslandId;
  waypoints: Vec2[]; // world pixel waypoints
  segmentLengths: number[];
  totalDistancePx: number;
  cruiseDurationSec: number;
  startDelaySec: number;
  endDelaySec: number;
  totalDurationSec: number;
  elapsedSec: number;
  x: number;
  y: number;
  headingX: number;
  headingY: number;
  altitude: number; // 0 on water/ground, 1 at full helicopter cruising altitude
  destinationLandPos: Vec2;
}

export function isNavigableWaterTile(tx: number, ty: number): boolean {
  if (tx < 0 || ty < 0 || tx >= MAP_WIDTH || ty >= MAP_HEIGHT) return false;
  const t = WORLD_TILES[ty][tx];
  return t === 'deep_water' || t === 'shallow_water';
}

function findNearestWaterTile(tx: number, ty: number): { x: number; y: number } {
  if (isNavigableWaterTile(tx, ty)) return { x: tx, y: ty };
  for (let r = 1; r <= 6; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const nx = tx + dx;
        const ny = ty + dy;
        if (isNavigableWaterTile(nx, ny)) return { x: nx, y: ny };
      }
    }
  }
  return { x: Math.max(0, Math.min(MAP_WIDTH - 1, tx)), y: Math.max(0, Math.min(MAP_HEIGHT - 1, ty)) };
}

function hasWaterLineOfSight(ax: number, ay: number, bx: number, by: number): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 2.5));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = Math.round(ax + dx * t);
    const y = Math.round(ay + dy * t);
    if (!isNavigableWaterTile(x, y)) return false;
  }
  return true;
}

const boatRouteCache = new Map<string, Vec2[]>();

// Computes an open-water sea route between two islands using A* over water tiles + string-pulling smoothing.
export function computeBoatWaypoints(fromId: IslandId, toId: IslandId): Vec2[] {
  const cacheKey = `${fromId}->${toId}`;
  const cached = boatRouteCache.get(cacheKey);
  if (cached) return cached;

  const fromIsl = ISLAND_BY_ID[fromId];
  const toIsl = ISLAND_BY_ID[toId];

  const start = findNearestWaterTile(fromIsl.waterBerthTile.x, fromIsl.waterBerthTile.y);
  const goal = findNearestWaterTile(toIsl.waterBerthTile.x, toIsl.waterBerthTile.y);

  const totalCells = MAP_WIDTH * MAP_HEIGHT;
  const idx = (x: number, y: number) => y * MAP_WIDTH + x;

  const gScore = new Float32Array(totalCells).fill(Infinity);
  const fScore = new Float32Array(totalCells).fill(Infinity);
  const cameFrom = new Int32Array(totalCells).fill(-1);
  const closed = new Uint8Array(totalCells);
  const inOpen = new Uint8Array(totalCells);

  const startIdx = idx(start.x, start.y);
  const goalIdx = idx(goal.x, goal.y);
  gScore[startIdx] = 0;
  fScore[startIdx] = Math.hypot(goal.x - start.x, goal.y - start.y);

  // Compact open array (grid is small enough that fast linear min-pop takes < 1.5ms and is cached)
  const openList: number[] = [startIdx];
  inOpen[startIdx] = 1;

  const dirs = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.414],
    [-1, 1, 1.414],
    [1, -1, 1.414],
    [-1, -1, 1.414],
  ];

  let found = false;
  while (openList.length > 0) {
    let bestPos = 0;
    let bestF = fScore[openList[0]];
    for (let i = 1; i < openList.length; i++) {
      const f = fScore[openList[i]];
      if (f < bestF) {
        bestF = f;
        bestPos = i;
      }
    }

    const current = openList[bestPos];
    openList[bestPos] = openList[openList.length - 1];
    openList.pop();
    inOpen[current] = 0;

    if (current === goalIdx) {
      found = true;
      break;
    }

    closed[current] = 1;
    const cx = current % MAP_WIDTH;
    const cy = Math.floor(current / MAP_WIDTH);

    for (const [dx, dy, baseCost] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!isNavigableWaterTile(nx, ny)) continue;
      // Prevent diagonal corner-cutting across land
      if (dx !== 0 && dy !== 0) {
        if (!isNavigableWaterTile(cx + dx, cy) || !isNavigableWaterTile(cx, cy + dy)) {
          continue;
        }
      }
      const nIdx = idx(nx, ny);
      if (closed[nIdx]) continue;

      // Slight preference for deep_water so the boat curves smoothly away from shoals
      const tilePenalty = WORLD_TILES[ny][nx] === 'shallow_water' ? 0.25 : 0;
      const tentativeG = gScore[current] + baseCost + tilePenalty;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = current;
        gScore[nIdx] = tentativeG;
        fScore[nIdx] = tentativeG + Math.hypot(goal.x - nx, goal.y - ny);
        if (!inOpen[nIdx]) {
          openList.push(nIdx);
          inOpen[nIdx] = 1;
        }
      }
    }
  }

  let tilePath: { x: number; y: number }[] = [];
  if (found) {
    let cur = goalIdx;
    while (cur !== -1) {
      tilePath.push({ x: cur % MAP_WIDTH, y: Math.floor(cur / MAP_WIDTH) });
      cur = cameFrom[cur];
    }
    tilePath.reverse();
  } else {
    tilePath = [start, goal];
  }

  // String-pull smoothing so the boat sails cleanly along long graceful sea headings
  const smoothed: { x: number; y: number }[] = [tilePath[0]];
  let anchor = 0;
  while (anchor < tilePath.length - 1) {
    let furthest = anchor + 1;
    for (let probe = tilePath.length - 1; probe > anchor + 1; probe--) {
      if (
        hasWaterLineOfSight(
          tilePath[anchor].x,
          tilePath[anchor].y,
          tilePath[probe].x,
          tilePath[probe].y
        )
      ) {
        furthest = probe;
        break;
      }
    }
    smoothed.push(tilePath[furthest]);
    anchor = furthest;
  }

  const worldWaypoints: Vec2[] = smoothed.map((pt) => ({
    x: (pt.x + 0.5) * TILE_SIZE,
    y: (pt.y + 0.5) * TILE_SIZE,
  }));

  boatRouteCache.set(cacheKey, worldWaypoints);
  return worldWaypoints;
}

export function computeHelicopterWaypoints(
  fromId: IslandId,
  toId: IslandId,
  originOverride?: Vec2
): Vec2[] {
  const fromIsl = ISLAND_BY_ID[fromId];
  const toIsl = ISLAND_BY_ID[toId];
  const start: Vec2 = originOverride ?? {
    x: (fromIsl.helipadTile.x + 1) * TILE_SIZE,
    y: (fromIsl.helipadTile.y + 1) * TILE_SIZE,
  };
  const end: Vec2 = {
    x: (toIsl.helipadTile.x + 1) * TILE_SIZE,
    y: (toIsl.helipadTile.y + 1) * TILE_SIZE,
  };
  return [start, end];
}

export function computePathLength(waypoints: Vec2[]): {
  segmentLengths: number[];
  totalDistancePx: number;
} {
  const segmentLengths: number[] = [];
  let totalDistancePx = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const len = Math.hypot(
      waypoints[i + 1].x - waypoints[i].x,
      waypoints[i + 1].y - waypoints[i].y
    );
    segmentLengths.push(len);
    totalDistancePx += len;
  }
  return { segmentLengths, totalDistancePx };
}

export function estimateTransitMetrics(
  fromId: IslandId,
  toId: IslandId,
  mode: TransitMode
): { durationSec: number; distanceTiles: number } {
  if (fromId === toId) return { durationSec: 0, distanceTiles: 0 };
  const waypoints =
    mode === 'boat'
      ? computeBoatWaypoints(fromId, toId)
      : computeHelicopterWaypoints(fromId, toId);
  const { totalDistancePx } = computePathLength(waypoints);
  const speed = mode === 'boat' ? BOAT_SPEED_PX : HELI_SPEED_PX;
  const delays =
    mode === 'boat' ? BOAT_BOARD_SEC + BOAT_DOCK_SEC : HELI_TAKEOFF_SEC + HELI_LAND_SEC;
  const durationSec = Math.max(1.2, totalDistancePx / speed + delays);
  return {
    durationSec: Number(durationSec.toFixed(1)),
    distanceTiles: Math.round(totalDistancePx / TILE_SIZE),
  };
}

export function createActiveTransit(
  fromId: IslandId,
  toId: IslandId,
  mode: TransitMode,
  originOverride?: Vec2
): ActiveTransit {
  const waypoints =
    mode === 'boat'
      ? computeBoatWaypoints(fromId, toId)
      : computeHelicopterWaypoints(fromId, toId, originOverride);
  const { segmentLengths, totalDistancePx } = computePathLength(waypoints);
  const speed = mode === 'boat' ? BOAT_SPEED_PX : HELI_SPEED_PX;
  const startDelaySec = mode === 'boat' ? BOAT_BOARD_SEC : HELI_TAKEOFF_SEC;
  const endDelaySec = mode === 'boat' ? BOAT_DOCK_SEC : HELI_LAND_SEC;
  const cruiseDurationSec = Math.max(0.5, totalDistancePx / speed);
  const totalDurationSec = startDelaySec + cruiseDurationSec + endDelaySec;

  const targetIsl = ISLAND_BY_ID[toId];
  const destinationLandPos: Vec2 =
    mode === 'boat'
      ? {
          x: (targetIsl.arrivalTile.x + 0.5) * TILE_SIZE,
          y: (targetIsl.arrivalTile.y + 0.5) * TILE_SIZE,
        }
      : {
          x: (targetIsl.helipadTile.x + 1) * TILE_SIZE,
          y: (targetIsl.helipadTile.y + 1) * TILE_SIZE,
        };

  const first = waypoints[0];
  const second = waypoints[1] ?? first;
  const dx = second.x - first.x;
  const dy = second.y - first.y;
  const len = Math.max(0.001, Math.hypot(dx, dy));

  return {
    mode,
    fromIslandId: fromId,
    toIslandId: toId,
    waypoints,
    segmentLengths,
    totalDistancePx,
    cruiseDurationSec,
    startDelaySec,
    endDelaySec,
    totalDurationSec,
    elapsedSec: 0,
    x: first.x,
    y: first.y,
    headingX: dx / len,
    headingY: dy / len,
    altitude: 0,
    destinationLandPos,
  };
}

export function sampleTransitSnapshot(transit: ActiveTransit): TransitProgressSnapshot {
  const progress = Math.max(0, Math.min(1, transit.elapsedSec / transit.totalDurationSec));
  const remainingSec = Math.max(0, transit.totalDurationSec - transit.elapsedSec);

  let phase: TransitProgressSnapshot['phase'] = 'cruising';
  if (transit.elapsedSec < transit.startDelaySec) {
    phase = 'boarding';
  } else if (transit.elapsedSec > transit.startDelaySec + transit.cruiseDurationSec) {
    phase = 'landing';
  }

  return {
    mode: transit.mode,
    fromIslandId: transit.fromIslandId,
    toIslandId: transit.toIslandId,
    progress,
    remainingSec,
    totalSec: transit.totalDurationSec,
    phase,
    speedKnots: transit.mode === 'helicopter' ? 92 : 24,
  };
}

export function stepActiveTransit(
  transit: ActiveTransit,
  dt: number
): { arrived: boolean; snapshot: TransitProgressSnapshot } {
  transit.elapsedSec = Math.min(transit.totalDurationSec, transit.elapsedSec + Math.max(0, dt));

  if (transit.elapsedSec < transit.startDelaySec) {
    // Boarding / Helicopter liftoff
    const t = transit.elapsedSec / Math.max(0.01, transit.startDelaySec);
    transit.x = transit.waypoints[0].x;
    transit.y = transit.waypoints[0].y;
    transit.altitude = transit.mode === 'helicopter' ? Math.sin((t * Math.PI) / 2) : 0;
    return { arrived: false, snapshot: sampleTransitSnapshot(transit) };
  }

  const cruiseElapsed = transit.elapsedSec - transit.startDelaySec;
  if (cruiseElapsed <= transit.cruiseDurationSec) {
    // Smooth ease-in-out at the very start/end of cruising
    const rawP = Math.max(0, Math.min(1, cruiseElapsed / Math.max(0.01, transit.cruiseDurationSec)));
    const easedP =
      rawP < 0.08
        ? (rawP / 0.08) * (rawP / 0.08) * 0.08
        : rawP > 0.92
        ? 1 - ((1 - rawP) / 0.08) * ((1 - rawP) / 0.08) * 0.08
        : rawP;

    const targetDist = easedP * transit.totalDistancePx;
    let accum = 0;
    let segIdx = 0;
    while (
      segIdx < transit.segmentLengths.length - 1 &&
      accum + transit.segmentLengths[segIdx] < targetDist
    ) {
      accum += transit.segmentLengths[segIdx];
      segIdx++;
    }

    const segLen = Math.max(0.001, transit.segmentLengths[segIdx] ?? 1);
    const localT = Math.max(0, Math.min(1, (targetDist - accum) / segLen));
    const a = transit.waypoints[segIdx];
    const b = transit.waypoints[segIdx + 1] ?? a;
    transit.x = a.x + (b.x - a.x) * localT;
    transit.y = a.y + (b.y - a.y) * localT;

    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.max(0.001, Math.hypot(dx, dy));
    transit.headingX = dx / len;
    transit.headingY = dy / len;
    transit.altitude = transit.mode === 'helicopter' ? 1 : 0;
    return { arrived: false, snapshot: sampleTransitSnapshot(transit) };
  }

  // Landing / Docking phase
  const landElapsed = transit.elapsedSec - transit.startDelaySec - transit.cruiseDurationSec;
  const landT = Math.max(0, Math.min(1, landElapsed / Math.max(0.01, transit.endDelaySec)));
  const last = transit.waypoints[transit.waypoints.length - 1];
  transit.x = last.x;
  transit.y = last.y;
  transit.altitude = transit.mode === 'helicopter' ? Math.cos((landT * Math.PI) / 2) : 0;

  const arrived = transit.elapsedSec >= transit.totalDurationSec - 0.0001;
  return { arrived, snapshot: sampleTransitSnapshot(transit) };
}
