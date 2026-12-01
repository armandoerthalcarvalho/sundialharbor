export type Direction = 'up' | 'down' | 'left' | 'right';

export type GameMode = 'title' | 'playing' | 'paused' | 'gameover' | 'dead';

export type SubState = 'explore' | 'dialogue' | 'minigame' | 'journal' | 'transit' | 'traveling';

export type IslandId =
  | 'central'
  | 'botanical'
  | 'pavilion'
  | 'observatory'
  | 'clockwork'
  | 'hearthstone'
  | 'tideforge'
  | 'anglers'
  | 'stormwatch'
  | 'coral'
  | 'driftwood_shoal'
  | 'solstice_spire'
  | 'mirage_keys'
  | 'abyssal_arch'
  | 'cinder_atoll'
  | 'eclipse_citadel';

export type ShardId =
  | 'tide'
  | 'brass'
  | 'hearth'
  | 'star'
  | 'grove'
  | 'forge'
  | 'reef'
  | 'echo';

export type MiniGameId =
  | 'fishing'
  | 'clockwork'
  | 'bakery'
  | 'meteor'
  | 'garden'
  | 'forge'
  | 'reef'
  | 'chimes';

export type NpcId =
  | 'orin'
  | 'barnaby'
  | 'mira'
  | 'taro'
  | 'nyx'
  | 'flora'
  | 'kael'
  | 'veyra'
  | 'soren'
  | 'vane'
  | 'pippin'
  | 'marta'
  | 'gulliver'
  | 'cora'
  | 'bram'
  | 'zelda';

export type UpgradeId = 'swift_sandals' | 'lantern_charm';

export type WeaponId =
  | 'coral_harpoon'
  | 'gale_boots'
  | 'solar_rod'
  | 'brass_cutlass'
  | 'sun_prism'
  | 'briar_scythe'
  | 'echo_hammer';

export type SideQuestId =
  | 'harbor_letters'
  | 'lost_lenses'
  | 'sea_glass'
  | 'driftwood_song'
  | 'eclipse_bounty'
  | 'grandmaster_trial'
  | 'archipelago_chart'
  | 'corsair_hunt'
  | 'long_bridge_walk'
  | 'armory_collector'
  | 'shell_forager'
  | 'harbor_socialite'
  | 'folklore_listener'
  | 'sea_voyager'
  | 'sky_ace'
  | 'master_artisan'
  | 'ace_record_breaker'
  | 'iron_armored_bane'
  | 'far_reaches_scout'
  | 'sanctuary_outfitter';

export type SideQuestStatus = 'available' | 'active' | 'completed';

export type QuestItemKind = 'lens' | 'seaglass' | 'tuning_key';

export type EnemyKind = 'wraith' | 'husk_crab' | 'dread_corsair';

export type TransitMode = 'boat' | 'helicopter';

export type TileType =
  | 'deep_water'
  | 'shallow_water'
  | 'sand'
  | 'grass'
  | 'cobble'
  | 'wood_pier'
  | 'cliff'
  | 'wall'
  | 'roof_red'
  | 'roof_blue'
  | 'roof_brass'
  | 'roof_green'
  | 'bridge'
  | 'lighthouse_base'
  | 'flowers'
  | 'tide_pool'
  | 'helipad';

export interface Vec2 {
  x: number;
  y: number;
}

export interface IslandDefinition {
  id: IslandId;
  name: string;
  subtitle: string;
  isCentral: boolean;
  isFarIsolated?: boolean;
  linkedBridgeNote?: string;
  bounds: { x1: number; y1: number; x2: number; y2: number };
  dockTile: { x: number; y: number };
  waterBerthTile: { x: number; y: number };
  arrivalTile: { x: number; y: number };
  helipadTile: { x: number; y: number };
  hasBridge: boolean;
  boatCost: number;
  heliCost: number;
  danger: 'Safe' | 'Low' | 'Moderate' | 'High' | 'Extreme';
  npcId?: NpcId;
  shardId?: ShardId;
}

export interface TransitProgressSnapshot {
  mode: TransitMode;
  fromIslandId: IslandId;
  toIslandId: IslandId;
  progress: number; // 0..1
  remainingSec: number;
  totalSec: number;
  phase: 'boarding' | 'cruising' | 'landing';
  speedKnots: number;
}

export interface WeaponDefinition {
  id: WeaponId;
  name: string;
  sourceItem: string;
  howToUnlock: string;
  description: string;
  damage: number;
  range: number;
  cooldown: number;
  style: 'thrust' | 'dash' | 'projectile' | 'slash' | 'beam' | 'cleave' | 'slam';
  color: string;
  armorPiercing?: boolean;
  stunSec?: number;
  slowSec?: number;
  shellCost?: number;
}

export interface EnemySpawn {
  id: string;
  kind: EnemyKind;
  name: string;
  islandId: IslandId;
  x: number; // tile X
  y: number; // tile Y
  patrolRadius: number; // pixels
  maxHp: number;
  speed: number; // px/sec
  aggroRadius: number; // pixels
  contactDamage: number; // hearts
  shellReward: number;
  armored?: boolean;
  isBoss?: boolean;
}

export interface NpcDefinition {
  id: NpcId;
  name: string;
  role: string;
  islandId: IslandId;
  x: number; // tile X
  y: number; // tile Y
  facing: Direction;
  shardId?: ShardId;
  miniGameId?: MiniGameId;
  isLoreOnly?: boolean;
  accentColor: string;
  voicePitch: number;
  landmark: string;
}

export interface ShellSpawn {
  id: string;
  islandId: IslandId;
  x: number;
  y: number;
}

export interface QuestItemSpawn {
  id: string;
  questId: SideQuestId;
  islandId: IslandId;
  kind: QuestItemKind;
  label: string;
  x: number;
  y: number;
}

export interface SideQuestDefinition {
  id: SideQuestId;
  title: string;
  category:
    | 'Delivery'
    | 'Relic Hunt'
    | 'Combat'
    | 'Heavy Combat'
    | 'Mastery'
    | 'Craftsmanship'
    | 'High Score'
    | 'Voyage'
    | 'Expedition'
    | 'Pilgrimage'
    | 'Sailing'
    | 'Aviation'
    | 'Armory'
    | 'Outfitting'
    | 'Beachcombing'
    | 'Community'
    | 'Folklore'
    | 'Boss Hunt';
  giverId: NpcId;
  summary: string;
  targetCount: number;
  rewardShells: number;
  rewardWeaponId?: WeaponId;
  rewardNote: string;
}

export interface WorldProp {
  kind:
    | 'lantern'
    | 'pine'
    | 'boat'
    | 'crate'
    | 'sundial'
    | 'oven'
    | 'telescope'
    | 'signpost'
    | 'lighthouse_tower'
    | 'anvil'
    | 'greenhouse_planter'
    | 'harp_stand'
    | 'chart_table'
    | 'fountain'
    | 'helicopter'
    | 'ferry_post'
    | 'shipwreck'
    | 'sea_rock';
  x: number;
  y: number;
  islandId?: IslandId;
  label?: string;
}

export interface SaveData {
  version: number;
  playerX: number;
  playerY: number;
  playerFacing: Direction;
  currentIsland: IslandId;
  visitedIslands: IslandId[];
  playerHearts: number;
  maxHearts: number;
  shards: Record<ShardId, boolean>;
  shells: number;
  collectedShellIds: string[];
  metNpcs: NpcId[];
  miniGameBestScores: Record<MiniGameId, number>;
  miniGameWins: Record<MiniGameId, number>;
  upgrades: Record<UpgradeId, boolean>;
  weapons: Record<WeaponId, boolean>;
  equippedWeapon: WeaponId | null;
  enemiesDefeated: number;
  armoredDefeated: number;
  defeatedEnemyIds: string[];
  boatTripsCompleted: number;
  heliTripsCompleted: number;
  crossedLongBridge: boolean;
  sideQuests: Record<SideQuestId, SideQuestStatus>;
  collectedQuestItemIds: string[];
  deliveredLetterNpcIds: NpcId[];
  lighthouseLit: boolean;
  campaignCompleted: boolean;
  playTimeSeconds: number;
  muted: boolean;
  lastSavedAt: number;
}

export interface DialogueChoice {
  label: string;
  nextNodeId?: string;
  action?:
    | { type: 'start_minigame'; miniGameId: MiniGameId }
    | { type: 'buy_upgrade'; upgradeId: UpgradeId; cost: number }
    | { type: 'buy_weapon'; weaponId: WeaponId; cost: number }
    | { type: 'open_transit'; mode: TransitMode }
    | { type: 'accept_quest'; questId: SideQuestId }
    | { type: 'complete_quest'; questId: SideQuestId }
    | { type: 'deliver_letter'; npcId: NpcId }
    | { type: 'relight_lighthouse' }
    | { type: 'finish_campaign' }
    | { type: 'close' };
  requiresShells?: number;
  disabledReason?: string;
}

export interface DialogueNode {
  id: string;
  speakerId: NpcId;
  text: string;
  choices: DialogueChoice[];
}

export interface NearbyTarget {
  kind: 'npc' | 'lighthouse' | 'signpost' | 'ferry_dock' | 'helipad';
  id: string;
  label: string;
  x: number;
  y: number;
  islandId?: IslandId;
}

export interface MiniGameResult {
  miniGameId: MiniGameId;
  shardId: ShardId;
  won: boolean;
  score: number;
  shellsEarned: number;
  summary: string;
}
