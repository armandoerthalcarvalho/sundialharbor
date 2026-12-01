import {
  IslandId,
  MiniGameId,
  NpcId,
  SaveData,
  ShardId,
  SideQuestId,
  SideQuestStatus,
  TransitMode,
  UpgradeId,
  WeaponId,
} from './types';
import {
  FAR_ISOLATED_ISLAND_IDS,
  HELICOPTER_CHARTER_COST,
  ISLAND_BY_ID,
  ISLANDS,
  LETTER_RECIPIENTS,
  LORE_NPC_IDS,
  NPCS,
  PLAYER_SPAWN_TILE,
  QUEST_ITEM_SPAWNS,
  SIDE_QUEST_ORDER,
  SIDE_QUESTS,
  TILE_SIZE,
  TOTAL_SHARDS,
  TOTAL_SIDE_QUESTS,
  UPGRADE_CATALOG,
  WEAPON_ORDER,
  WEAPONS,
} from './worldData';
import { canStandAt } from './physics';

export const SAVE_STORAGE_KEY = 'sundial_harbor_save_v1';
export const SAVE_VERSION = 5;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function createDefaultSideQuests(): Record<SideQuestId, SideQuestStatus> {
  const map = {} as Record<SideQuestId, SideQuestStatus>;
  for (const id of SIDE_QUEST_ORDER) {
    map[id] = 'available';
  }
  return map;
}

export function createDefaultSave(now = Date.now()): SaveData {
  return {
    version: SAVE_VERSION,
    playerX: (PLAYER_SPAWN_TILE.x + 0.5) * TILE_SIZE,
    playerY: (PLAYER_SPAWN_TILE.y + 0.5) * TILE_SIZE,
    playerFacing: 'down',
    currentIsland: 'central',
    visitedIslands: ['central'],
    playerHearts: 3,
    maxHearts: 3,
    shards: {
      tide: false,
      brass: false,
      hearth: false,
      star: false,
      grove: false,
      forge: false,
      reef: false,
      echo: false,
    },
    shells: 0,
    collectedShellIds: [],
    metNpcs: [],
    miniGameBestScores: {
      fishing: 0,
      clockwork: 0,
      bakery: 0,
      meteor: 0,
      garden: 0,
      forge: 0,
      reef: 0,
      chimes: 0,
    },
    miniGameWins: {
      fishing: 0,
      clockwork: 0,
      bakery: 0,
      meteor: 0,
      garden: 0,
      forge: 0,
      reef: 0,
      chimes: 0,
    },
    upgrades: {
      swift_sandals: false,
      lantern_charm: false,
    },
    weapons: {
      coral_harpoon: false,
      gale_boots: false,
      solar_rod: false,
      brass_cutlass: false,
      sun_prism: false,
      briar_scythe: false,
      echo_hammer: false,
    },
    equippedWeapon: null,
    enemiesDefeated: 0,
    armoredDefeated: 0,
    defeatedEnemyIds: [],
    boatTripsCompleted: 0,
    heliTripsCompleted: 0,
    crossedLongBridge: false,
    sideQuests: createDefaultSideQuests(),
    collectedQuestItemIds: [],
    deliveredLetterNpcIds: [],
    lighthouseLit: false,
    campaignCompleted: false,
    playTimeSeconds: 0,
    muted: false,
    lastSavedAt: now,
  };
}

export function countCollectedShards(save: SaveData): number {
  return Object.values(save.shards).filter(Boolean).length;
}

export function countCompletedSideQuests(save: SaveData): number {
  return SIDE_QUEST_ORDER.filter((id) => save.sideQuests[id] === 'completed').length;
}

export function areAllSideQuestsCompleted(save: SaveData): boolean {
  return countCompletedSideQuests(save) >= TOTAL_SIDE_QUESTS;
}

export function isTrueEndingReady(save: SaveData): boolean {
  return (
    save.lighthouseLit &&
    countCollectedShards(save) === TOTAL_SHARDS &&
    areAllSideQuestsCompleted(save)
  );
}

export function getUnlockedWeapons(save: SaveData): WeaponId[] {
  return WEAPON_ORDER.filter((id) => save.weapons[id]);
}

export function getTotalBestScore(save: SaveData): number {
  return Object.values(save.miniGameBestScores).reduce((sum, v) => sum + v, 0);
}

export function getSideQuestProgress(save: SaveData, questId: SideQuestId): number {
  const target = SIDE_QUESTS[questId].targetCount;
  switch (questId) {
    case 'harbor_letters':
      return Math.min(target, save.deliveredLetterNpcIds.length);
    case 'eclipse_bounty':
      return Math.min(target, save.enemiesDefeated);
    case 'iron_armored_bane':
      return Math.min(target, save.armoredDefeated);
    case 'corsair_hunt':
      return save.defeatedEnemyIds.includes('boss_dread_corsair') ? 1 : 0;
    case 'grandmaster_trial':
      return Math.min(
        target,
        Object.values(save.miniGameBestScores).filter((score) => score >= 400).length
      );
    case 'master_artisan':
      return Math.min(
        target,
        Object.values(save.miniGameWins).filter((wins) => wins >= 1).length
      );
    case 'ace_record_breaker':
      return Math.min(target, getTotalBestScore(save));
    case 'archipelago_chart':
      return Math.min(target, save.visitedIslands.length);
    case 'far_reaches_scout':
      return Math.min(
        target,
        FAR_ISOLATED_ISLAND_IDS.filter((id) => save.visitedIslands.includes(id)).length
      );
    case 'long_bridge_walk':
      return save.crossedLongBridge ? 1 : 0;
    case 'sea_voyager':
      return Math.min(target, save.boatTripsCompleted);
    case 'sky_ace':
      return Math.min(target, save.heliTripsCompleted);
    case 'armory_collector':
      return Math.min(target, getUnlockedWeapons(save).length);
    case 'sanctuary_outfitter':
      return (save.upgrades.swift_sandals ? 1 : 0) + (save.upgrades.lantern_charm ? 1 : 0);
    case 'shell_forager':
      return Math.min(target, save.collectedShellIds.length);
    case 'harbor_socialite':
      return Math.min(target, save.metNpcs.length);
    case 'folklore_listener':
      return Math.min(
        target,
        LORE_NPC_IDS.filter((id) => save.metNpcs.includes(id)).length
      );
    default:
      return Math.min(
        target,
        QUEST_ITEM_SPAWNS.filter(
          (item) => item.questId === questId && save.collectedQuestItemIds.includes(item.id)
        ).length
      );
  }
}

export function isSideQuestReadyToTurnIn(save: SaveData, questId: SideQuestId): boolean {
  if (save.sideQuests[questId] !== 'active') return false;
  return getSideQuestProgress(save, questId) >= SIDE_QUESTS[questId].targetCount;
}

export function hasSavedProgress(storage: StorageLike | null = getBrowserStorage()): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(SAVE_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

export function getBrowserStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function sanitizeNumber(val: unknown, fallback: number, min = 0): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, val);
}

function sanitizeQuestStatus(val: unknown): SideQuestStatus {
  if (val === 'active' || val === 'completed') return val;
  return 'available';
}

function sanitizeSave(raw: unknown): SaveData {
  const base = createDefaultSave();
  if (!raw || typeof raw !== 'object') return base;

  const obj = raw as Record<string, unknown>;
  const prevVersion = typeof obj.version === 'number' ? obj.version : 1;

  const rawX = sanitizeNumber(obj.playerX, base.playerX, 0);
  const rawY = sanitizeNumber(obj.playerY, base.playerY, 0);
  const safePos =
    prevVersion >= SAVE_VERSION && canStandAt(rawX, rawY)
      ? { x: rawX, y: rawY }
      : { x: base.playerX, y: base.playerY };

  const facing =
    obj.playerFacing === 'up' ||
    obj.playerFacing === 'down' ||
    obj.playerFacing === 'left' ||
    obj.playerFacing === 'right'
      ? obj.playerFacing
      : 'down';

  const validIslandIds = new Set<IslandId>(ISLANDS.map((i) => i.id));
  const currentIsland: IslandId =
    prevVersion >= SAVE_VERSION && validIslandIds.has(obj.currentIsland as IslandId)
      ? (obj.currentIsland as IslandId)
      : 'central';

  const visitedIslands: IslandId[] = Array.isArray(obj.visitedIslands)
    ? Array.from(
        new Set([
          'central' as IslandId,
          ...obj.visitedIslands.filter((id): id is IslandId =>
            validIslandIds.has(id as IslandId)
          ),
        ])
      )
    : ['central'];

  const rawShards = (obj.shards && typeof obj.shards === 'object' ? obj.shards : {}) as Record<
    string,
    unknown
  >;
  const rawBest = (
    obj.miniGameBestScores && typeof obj.miniGameBestScores === 'object'
      ? obj.miniGameBestScores
      : {}
  ) as Record<string, unknown>;
  const rawWins = (
    obj.miniGameWins && typeof obj.miniGameWins === 'object' ? obj.miniGameWins : {}
  ) as Record<string, unknown>;
  const rawUpgrades = (
    obj.upgrades && typeof obj.upgrades === 'object' ? obj.upgrades : {}
  ) as Record<string, unknown>;
  const rawWeapons = (
    obj.weapons && typeof obj.weapons === 'object' ? obj.weapons : {}
  ) as Record<string, unknown>;
  const rawQuests = (
    obj.sideQuests && typeof obj.sideQuests === 'object' ? obj.sideQuests : {}
  ) as Record<string, unknown>;

  const validNpcIds = new Set<NpcId>(NPCS.map((n) => n.id));
  const metNpcs = Array.isArray(obj.metNpcs)
    ? Array.from(new Set(obj.metNpcs.filter((id): id is NpcId => validNpcIds.has(id as NpcId))))
    : [];

  const collectedShellIds = Array.isArray(obj.collectedShellIds)
    ? Array.from(new Set(obj.collectedShellIds.filter((id): id is string => typeof id === 'string')))
    : [];

  const collectedQuestItemIds = Array.isArray(obj.collectedQuestItemIds)
    ? Array.from(
        new Set(obj.collectedQuestItemIds.filter((id): id is string => typeof id === 'string'))
      )
    : [];

  const defeatedEnemyIds = Array.isArray(obj.defeatedEnemyIds)
    ? Array.from(new Set(obj.defeatedEnemyIds.filter((id): id is string => typeof id === 'string')))
    : [];

  const validLetterIds = new Set<NpcId>(LETTER_RECIPIENTS);
  const deliveredLetterNpcIds = Array.isArray(obj.deliveredLetterNpcIds)
    ? Array.from(
        new Set(
          obj.deliveredLetterNpcIds.filter((id): id is NpcId => validLetterIds.has(id as NpcId))
        )
      )
    : [];

  const shards: Record<ShardId, boolean> = {
    tide: Boolean(rawShards.tide),
    brass: Boolean(rawShards.brass),
    hearth: Boolean(rawShards.hearth),
    star: Boolean(rawShards.star),
    grove: Boolean(rawShards.grove),
    forge: Boolean(rawShards.forge),
    reef: Boolean(rawShards.reef),
    echo: Boolean(rawShards.echo),
  };

  const upgrades: Record<UpgradeId, boolean> = {
    swift_sandals: Boolean(rawUpgrades.swift_sandals),
    lantern_charm: Boolean(rawUpgrades.lantern_charm),
  };

  const sideQuests = createDefaultSideQuests();
  for (const qId of SIDE_QUEST_ORDER) {
    sideQuests[qId] = sanitizeQuestStatus(rawQuests[qId]);
  }

  const weapons: Record<WeaponId, boolean> = {
    coral_harpoon: Boolean(rawWeapons.coral_harpoon),
    gale_boots: Boolean(rawWeapons.gale_boots) || upgrades.swift_sandals,
    solar_rod: Boolean(rawWeapons.solar_rod) || upgrades.lantern_charm,
    brass_cutlass:
      Boolean(rawWeapons.brass_cutlass) || sideQuests.harbor_letters === 'completed',
    sun_prism: Boolean(rawWeapons.sun_prism) || sideQuests.lost_lenses === 'completed',
    briar_scythe: Boolean(rawWeapons.briar_scythe) || sideQuests.sea_glass === 'completed',
    echo_hammer: Boolean(rawWeapons.echo_hammer) || sideQuests.driftwood_song === 'completed',
  };

  const unlockedList = WEAPON_ORDER.filter((w) => weapons[w]);
  const rawEq = obj.equippedWeapon as WeaponId | null;
  const equippedWeapon: WeaponId | null =
    rawEq && weapons[rawEq] ? rawEq : unlockedList[0] ?? null;

  const maxHearts = Math.max(3, Math.floor(sanitizeNumber(obj.maxHearts, 3, 3)));
  const playerHearts = Math.min(
    maxHearts,
    Math.max(1, Math.floor(sanitizeNumber(obj.playerHearts, maxHearts, 1)))
  );

  const allEight = Object.values(shards).filter(Boolean).length === TOTAL_SHARDS;
  const lighthouseLit = Boolean(obj.lighthouseLit) && allEight;
  const allQuestsDone = SIDE_QUEST_ORDER.every((id) => sideQuests[id] === 'completed');

  return {
    version: SAVE_VERSION,
    playerX: safePos.x,
    playerY: safePos.y,
    playerFacing: facing,
    currentIsland,
    visitedIslands,
    playerHearts,
    maxHearts,
    shards,
    shells: Math.floor(sanitizeNumber(obj.shells, 0, 0)),
    collectedShellIds,
    metNpcs,
    miniGameBestScores: {
      fishing: Math.floor(sanitizeNumber(rawBest.fishing, 0, 0)),
      clockwork: Math.floor(sanitizeNumber(rawBest.clockwork, 0, 0)),
      bakery: Math.floor(sanitizeNumber(rawBest.bakery, 0, 0)),
      meteor: Math.floor(sanitizeNumber(rawBest.meteor, 0, 0)),
      garden: Math.floor(sanitizeNumber(rawBest.garden, 0, 0)),
      forge: Math.floor(sanitizeNumber(rawBest.forge, 0, 0)),
      reef: Math.floor(sanitizeNumber(rawBest.reef, 0, 0)),
      chimes: Math.floor(sanitizeNumber(rawBest.chimes, 0, 0)),
    },
    miniGameWins: {
      fishing: Math.floor(sanitizeNumber(rawWins.fishing, 0, 0)),
      clockwork: Math.floor(sanitizeNumber(rawWins.clockwork, 0, 0)),
      bakery: Math.floor(sanitizeNumber(rawWins.bakery, 0, 0)),
      meteor: Math.floor(sanitizeNumber(rawWins.meteor, 0, 0)),
      garden: Math.floor(sanitizeNumber(rawWins.garden, 0, 0)),
      forge: Math.floor(sanitizeNumber(rawWins.forge, 0, 0)),
      reef: Math.floor(sanitizeNumber(rawWins.reef, 0, 0)),
      chimes: Math.floor(sanitizeNumber(rawWins.chimes, 0, 0)),
    },
    upgrades,
    weapons,
    equippedWeapon,
    enemiesDefeated: Math.floor(sanitizeNumber(obj.enemiesDefeated, 0, 0)),
    armoredDefeated: Math.floor(sanitizeNumber(obj.armoredDefeated, 0, 0)),
    defeatedEnemyIds,
    boatTripsCompleted: Math.floor(sanitizeNumber(obj.boatTripsCompleted, 0, 0)),
    heliTripsCompleted: Math.floor(sanitizeNumber(obj.heliTripsCompleted, 0, 0)),
    crossedLongBridge: Boolean(obj.crossedLongBridge),
    sideQuests,
    collectedQuestItemIds,
    deliveredLetterNpcIds,
    lighthouseLit,
    campaignCompleted: Boolean(obj.campaignCompleted) && lighthouseLit && allQuestsDone,
    playTimeSeconds: sanitizeNumber(obj.playTimeSeconds, 0, 0),
    muted: Boolean(obj.muted),
    lastSavedAt: sanitizeNumber(obj.lastSavedAt, Date.now(), 0),
  };
}

export function loadSave(storage: StorageLike | null = getBrowserStorage()): SaveData {
  if (!storage) return createDefaultSave();
  try {
    const raw = storage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return createDefaultSave();
    return sanitizeSave(JSON.parse(raw));
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(
  save: SaveData,
  storage: StorageLike | null = getBrowserStorage()
): boolean {
  if (!storage) return false;
  try {
    const payload: SaveData = {
      ...save,
      version: SAVE_VERSION,
      lastSavedAt: Date.now(),
    };
    storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearSave(storage: StorageLike | null = getBrowserStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export function applyShellPickup(save: SaveData, shellId: string): SaveData {
  if (save.collectedShellIds.includes(shellId)) return save;
  return {
    ...save,
    shells: save.shells + 1,
    collectedShellIds: [...save.collectedShellIds, shellId],
  };
}

export function applyQuestItemPickup(save: SaveData, itemId: string): SaveData {
  if (save.collectedQuestItemIds.includes(itemId)) return save;
  return {
    ...save,
    collectedQuestItemIds: [...save.collectedQuestItemIds, itemId],
  };
}

export function applyAcceptSideQuest(save: SaveData, questId: SideQuestId): SaveData {
  if (save.sideQuests[questId] !== 'available') return save;
  return {
    ...save,
    sideQuests: {
      ...save.sideQuests,
      [questId]: 'active',
    },
  };
}

export function applyDeliverLetter(save: SaveData, npcId: NpcId): SaveData {
  if (
    save.sideQuests.harbor_letters !== 'active' ||
    !LETTER_RECIPIENTS.includes(npcId) ||
    save.deliveredLetterNpcIds.includes(npcId)
  ) {
    return save;
  }
  return {
    ...save,
    deliveredLetterNpcIds: [...save.deliveredLetterNpcIds, npcId],
  };
}

export function applyCompleteSideQuest(
  save: SaveData,
  questId: SideQuestId
): { next: SaveData; completed: boolean; unlockedWeapon: WeaponId | null } {
  if (!isSideQuestReadyToTurnIn(save, questId)) {
    return { next: save, completed: false, unlockedWeapon: null };
  }
  const quest = SIDE_QUESTS[questId];
  const weaponId = quest.rewardWeaponId ?? null;
  const nextWeapons = weaponId ? { ...save.weapons, [weaponId]: true } : save.weapons;
  const nextEquipped = weaponId && !save.equippedWeapon ? weaponId : save.equippedWeapon;

  return {
    completed: true,
    unlockedWeapon: weaponId,
    next: {
      ...save,
      shells: save.shells + quest.rewardShells,
      weapons: nextWeapons,
      equippedWeapon: nextEquipped,
      sideQuests: {
        ...save.sideQuests,
        [questId]: 'completed',
      },
    },
  };
}

export function applyNpcMet(save: SaveData, npcId: NpcId): SaveData {
  if (save.metNpcs.includes(npcId)) return save;
  return {
    ...save,
    metNpcs: [...save.metNpcs, npcId],
  };
}

export function applyVisitIsland(save: SaveData, islandId: IslandId): SaveData {
  const already = save.visitedIslands.includes(islandId);
  if (already && save.currentIsland === islandId) return save;
  return {
    ...save,
    currentIsland: islandId,
    visitedIslands: already ? save.visitedIslands : [...save.visitedIslands, islandId],
  };
}

export function applyCrossLongBridge(save: SaveData): SaveData {
  if (save.crossedLongBridge) return save;
  return {
    ...save,
    crossedLongBridge: true,
  };
}

export function getBoatFare(fromIsland: IslandId, toIsland: IslandId, shells: number): number {
  if (fromIsland === toIsland) return 0;
  // Emergency free rowboat back to Sundial Isle if completely broke on an outer island (anti-softlock!)
  if (toIsland === 'central' && !ISLAND_BY_ID[fromIsland].hasBridge && shells === 0) {
    return 0;
  }
  if (toIsland === 'central') return 1;
  return ISLAND_BY_ID[toIsland].boatCost;
}

export function canTravelByBoat(fromIsland: IslandId, toIsland: IslandId): boolean {
  if (fromIsland === toIsland) return false;
  return fromIsland === 'central' || toIsland === 'central';
}

export function applyTransitTravel(
  save: SaveData,
  targetIslandId: IslandId,
  mode: TransitMode
): { next: SaveData; traveled: boolean; cost: number; reason?: string } {
  if (targetIslandId === save.currentIsland) {
    return { next: save, traveled: false, cost: 0, reason: 'Already on this island' };
  }

  const target = ISLAND_BY_ID[targetIslandId];
  if (mode === 'boat') {
    if (!canTravelByBoat(save.currentIsland, targetIslandId)) {
      return {
        next: save,
        traveled: false,
        cost: 0,
        reason: 'Ferry boats route through Sundial Isle. Use Helicopter for direct outer-isle flights!',
      };
    }
    const cost = getBoatFare(save.currentIsland, targetIslandId, save.shells);
    if (save.shells < cost) {
      return { next: save, traveled: false, cost, reason: `Need ${cost} Tide Shells` };
    }
    const visited = save.visitedIslands.includes(targetIslandId)
      ? save.visitedIslands
      : [...save.visitedIslands, targetIslandId];
    return {
      traveled: true,
      cost,
      next: {
        ...save,
        shells: save.shells - cost,
        currentIsland: targetIslandId,
        visitedIslands: visited,
        boatTripsCompleted: save.boatTripsCompleted + 1,
        playerX: (target.arrivalTile.x + 0.5) * TILE_SIZE,
        playerY: (target.arrivalTile.y + 0.5) * TILE_SIZE,
        playerFacing: 'down',
      },
    };
  }

  const cost = HELICOPTER_CHARTER_COST;
  if (save.shells < cost) {
    return { next: save, traveled: false, cost, reason: `Helicopter charter costs ${cost} Tide Shells` };
  }
  const visited = save.visitedIslands.includes(targetIslandId)
    ? save.visitedIslands
    : [...save.visitedIslands, targetIslandId];
  return {
    traveled: true,
    cost,
    next: {
      ...save,
      shells: save.shells - cost,
      currentIsland: targetIslandId,
      visitedIslands: visited,
      heliTripsCompleted: save.heliTripsCompleted + 1,
      playerX: (target.helipadTile.x + 1) * TILE_SIZE,
      playerY: (target.helipadTile.y + 1) * TILE_SIZE,
      playerFacing: 'down',
    },
  };
}

export function applyTransitDeparture(
  save: SaveData,
  targetIslandId: IslandId,
  mode: TransitMode
): { next: SaveData; allowed: boolean; cost: number; reason?: string } {
  if (targetIslandId === save.currentIsland) {
    return { next: save, allowed: false, cost: 0, reason: 'Already on this island' };
  }
  if (mode === 'boat') {
    if (!canTravelByBoat(save.currentIsland, targetIslandId)) {
      return {
        next: save,
        allowed: false,
        cost: 0,
        reason:
          'Ferry boats route through Sundial Isle. Use Sky-Chopper for direct outer-isle flights!',
      };
    }
    const cost = getBoatFare(save.currentIsland, targetIslandId, save.shells);
    if (save.shells < cost) {
      return { next: save, allowed: false, cost, reason: `Need ${cost} Tide Shells` };
    }
    return {
      allowed: true,
      cost,
      next: {
        ...save,
        shells: save.shells - cost,
      },
    };
  }

  const cost = HELICOPTER_CHARTER_COST;
  if (save.shells < cost) {
    return {
      next: save,
      allowed: false,
      cost,
      reason: `Sky-Chopper charter costs ${cost} Tide Shells`,
    };
  }
  return {
    allowed: true,
    cost,
    next: {
      ...save,
      shells: save.shells - cost,
    },
  };
}

export function applyTransitArrival(
  save: SaveData,
  targetIslandId: IslandId,
  landPos: { x: number; y: number },
  mode?: TransitMode
): SaveData {
  const visited = save.visitedIslands.includes(targetIslandId)
    ? save.visitedIslands
    : [...save.visitedIslands, targetIslandId];
  return {
    ...save,
    currentIsland: targetIslandId,
    visitedIslands: visited,
    boatTripsCompleted:
      mode === 'boat' ? save.boatTripsCompleted + 1 : save.boatTripsCompleted,
    heliTripsCompleted:
      mode === 'helicopter' ? save.heliTripsCompleted + 1 : save.heliTripsCompleted,
    playerX: landPos.x,
    playerY: landPos.y,
    playerFacing: 'down',
  };
}

export function applyMiniGameCompletion(
  save: SaveData,
  miniGameId: MiniGameId,
  shardId: ShardId,
  won: boolean,
  score: number,
  shellsEarned: number
): SaveData {
  const cleanScore = Math.max(0, Math.round(score));
  const cleanShells = Math.max(0, Math.round(shellsEarned));
  return {
    ...save,
    shells: save.shells + cleanShells,
    shards: won ? { ...save.shards, [shardId]: true } : save.shards,
    miniGameBestScores: {
      ...save.miniGameBestScores,
      [miniGameId]: Math.max(save.miniGameBestScores[miniGameId], cleanScore),
    },
    miniGameWins: {
      ...save.miniGameWins,
      [miniGameId]: save.miniGameWins[miniGameId] + (won ? 1 : 0),
    },
  };
}

export function applyUpgradePurchase(
  save: SaveData,
  upgradeId: UpgradeId
): { next: SaveData; purchased: boolean; unlockedWeapon: WeaponId | null } {
  const item = UPGRADE_CATALOG[upgradeId];
  if (!item || save.upgrades[upgradeId] || save.shells < item.cost) {
    return { next: save, purchased: false, unlockedWeapon: null };
  }
  const unlockedWeapon: WeaponId = upgradeId === 'swift_sandals' ? 'gale_boots' : 'solar_rod';
  return {
    purchased: true,
    unlockedWeapon,
    next: {
      ...save,
      shells: save.shells - item.cost,
      upgrades: {
        ...save.upgrades,
        [upgradeId]: true,
      },
      weapons: {
        ...save.weapons,
        [unlockedWeapon]: true,
      },
      equippedWeapon: save.equippedWeapon ?? unlockedWeapon,
    },
  };
}

export function applyBuyWeapon(
  save: SaveData,
  weaponId: WeaponId
): { next: SaveData; purchased: boolean } {
  const def = WEAPONS[weaponId];
  if (!def || !def.shellCost || save.weapons[weaponId] || save.shells < def.shellCost) {
    return { next: save, purchased: false };
  }
  return {
    purchased: true,
    next: {
      ...save,
      shells: save.shells - def.shellCost,
      weapons: {
        ...save.weapons,
        [weaponId]: true,
      },
      equippedWeapon: weaponId,
    },
  };
}

export function applyEquipWeapon(save: SaveData, weaponId: WeaponId): SaveData {
  if (!save.weapons[weaponId]) return save;
  return {
    ...save,
    equippedWeapon: weaponId,
  };
}

export function applyCycleWeapon(save: SaveData): SaveData {
  const unlocked = getUnlockedWeapons(save);
  if (unlocked.length === 0) return save;
  const idx = save.equippedWeapon ? unlocked.indexOf(save.equippedWeapon) : -1;
  const nextW = unlocked[(idx + 1) % unlocked.length];
  return {
    ...save,
    equippedWeapon: nextW,
  };
}

export function applyEnemyDefeated(
  save: SaveData,
  enemyId: string,
  shellReward: number,
  isArmored = false
): SaveData {
  const defeatedEnemyIds = save.defeatedEnemyIds.includes(enemyId)
    ? save.defeatedEnemyIds
    : [...save.defeatedEnemyIds, enemyId];
  return {
    ...save,
    shells: save.shells + Math.max(0, Math.round(shellReward)),
    enemiesDefeated: save.enemiesDefeated + 1,
    armoredDefeated: isArmored ? save.armoredDefeated + 1 : save.armoredDefeated,
    defeatedEnemyIds,
  };
}

export function applyPlayerDamage(
  save: SaveData,
  damage: number
): { next: SaveData; died: boolean } {
  const nextHearts = Math.max(0, save.playerHearts - Math.max(1, damage));
  return {
    died: nextHearts <= 0,
    next: {
      ...save,
      playerHearts: nextHearts,
    },
  };
}

export function applyHealPlayer(save: SaveData): SaveData {
  return {
    ...save,
    playerHearts: save.maxHearts,
  };
}

// Relighting the lighthouse sets lighthouseLit = true, but does NOT finish the campaign
// unless ALL 20 quests are ALSO completed!
export function applyRelightLighthouse(
  save: SaveData
): { next: SaveData; relit: boolean; allQuestsComplete: boolean } {
  if (countCollectedShards(save) < TOTAL_SHARDS) {
    return { next: save, relit: false, allQuestsComplete: false };
  }
  const allQuestsComplete = areAllSideQuestsCompleted(save);
  return {
    relit: true,
    allQuestsComplete,
    next: {
      ...save,
      lighthouseLit: true,
    },
  };
}

// True Ending: Only finishes the campaign when the player returns to Elder Orin
// with ALL 8 Sunshards (Lighthouse lit) AND ALL 20 Quests completed!
export function applyFinishCampaign(
  save: SaveData
): { next: SaveData; finished: boolean; remainingQuests: number } {
  const remainingQuests = Math.max(0, TOTAL_SIDE_QUESTS - countCompletedSideQuests(save));
  if (!save.lighthouseLit || countCollectedShards(save) < TOTAL_SHARDS || remainingQuests > 0) {
    return { next: save, finished: false, remainingQuests };
  }
  return {
    finished: true,
    remainingQuests: 0,
    next: {
      ...save,
      campaignCompleted: true,
    },
  };
}
