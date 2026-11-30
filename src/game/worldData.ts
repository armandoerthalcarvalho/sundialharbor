import {
  EnemySpawn,
  IslandDefinition,
  IslandId,
  MiniGameId,
  NpcDefinition,
  NpcId,
  QuestItemSpawn,
  ShardId,
  ShellSpawn,
  SideQuestDefinition,
  SideQuestId,
  TileType,
  WeaponDefinition,
  WeaponId,
  WorldProp,
} from './types';

// Expanded 120x84 archipelago (2880x2016 px at 24x24 tiles) with organic irregular islands & far isolated reaches!
export const TILE_SIZE = 24;
export const MAP_WIDTH = 120;
export const MAP_HEIGHT = 84;

export const TOTAL_SHARDS = 8;
export const TOTAL_ISLANDS = 12;
export const TOTAL_SIDE_QUESTS = 8;
export const HELICOPTER_CHARTER_COST = 12;

export const SHARD_ORDER: ShardId[] = [
  'tide',
  'brass',
  'hearth',
  'star',
  'grove',
  'forge',
  'reef',
  'echo',
];

export const WEAPON_ORDER: WeaponId[] = [
  'coral_harpoon',
  'gale_boots',
  'brass_cutlass',
  'solar_rod',
  'briar_scythe',
  'echo_hammer',
  'sun_prism',
];

export const SIDE_QUEST_ORDER: SideQuestId[] = [
  'harbor_letters',
  'lost_lenses',
  'sea_glass',
  'driftwood_song',
  'eclipse_bounty',
  'grandmaster_trial',
  'archipelago_chart',
  'corsair_hunt',
];

export const GAME_TO_SHARD: Record<MiniGameId, ShardId> = {
  fishing: 'tide',
  clockwork: 'brass',
  bakery: 'hearth',
  meteor: 'star',
  garden: 'grove',
  forge: 'forge',
  reef: 'reef',
  chimes: 'echo',
};

export const SHARD_TO_GAME: Record<ShardId, MiniGameId> = {
  tide: 'fishing',
  brass: 'clockwork',
  hearth: 'bakery',
  star: 'meteor',
  grove: 'garden',
  forge: 'forge',
  reef: 'reef',
  echo: 'chimes',
};

export const SHARD_META: Record<
  ShardId,
  { name: string; keeper: string; color: string; glow: string; location: string; miniGameTitle: string }
> = {
  tide: {
    name: 'Tide Sunshard',
    keeper: 'Capt. Barnaby',
    color: '#5bc0be',
    glow: '#a8f0ee',
    location: 'Angler’s Atoll (South Ferry)',
    miniGameTitle: 'Tide-Line Fishing',
  },
  brass: {
    name: 'Brass Sunshard',
    keeper: 'Mira the Clockmaker',
    color: '#f5b041',
    glow: '#fde08d',
    location: 'Clockwork Isle (West Bridge)',
    miniGameTitle: 'Sundial Alignment',
  },
  hearth: {
    name: 'Hearth Sunshard',
    keeper: 'Chef Taro',
    color: '#e86f51',
    glow: '#ffb6a3',
    location: 'Hearthstone Isle (East Bridge)',
    miniGameTitle: 'Hearth Recipe Match',
  },
  star: {
    name: 'Star Sunshard',
    keeper: 'Nyx the Astronomer',
    color: '#b794f4',
    glow: '#e4d5ff',
    location: 'Observatory Crag (NE Ferry)',
    miniGameTitle: 'Meteor Drift Catcher',
  },
  grove: {
    name: 'Grove Sunshard',
    keeper: 'Flora the Botanist',
    color: '#52c47c',
    glow: '#a6f2c0',
    location: 'Botanical Isle (NW Ferry)',
    miniGameTitle: 'Dew-Bloom Tending',
  },
  forge: {
    name: 'Forge Sunshard',
    keeper: 'Kael the Bellsmith',
    color: '#f08c3a',
    glow: '#ffd099',
    location: 'Tideforge Isle (SW Ferry)',
    miniGameTitle: 'Anvil Bell Tempering',
  },
  reef: {
    name: 'Reef Sunshard',
    keeper: 'Veyra the Cartographer',
    color: '#4ea8de',
    glow: '#a3dafc',
    location: 'Coral Cay (SE Ferry)',
    miniGameTitle: 'Tidal Chart Pairs',
  },
  echo: {
    name: 'Echo Sunshard',
    keeper: 'Soren the Bard',
    color: '#f075a8',
    glow: '#ffc2dc',
    location: 'Pavilion Islet (North Bridge)',
    miniGameTitle: 'Lantern Wind-Chime',
  },
};

export const UPGRADE_CATALOG = {
  swift_sandals: {
    id: 'swift_sandals' as const,
    name: 'Swift Harbor Sandals',
    cost: 6,
    description: 'Walk 32% faster and unlock the Gale-Kick Boots dash-strike weapon.',
  },
  lantern_charm: {
    id: 'lantern_charm' as const,
    name: 'Golden Lantern Charm',
    cost: 8,
    description: 'Generous mini-game windows and unlocks the ranged Solar Flare Rod weapon.',
  },
};

export const WEAPONS: Record<WeaponId, WeaponDefinition> = {
  coral_harpoon: {
    id: 'coral_harpoon',
    name: 'Coral Harpoon',
    sourceItem: 'Tide Shells (4)',
    howToUnlock: 'Forge with 4 Tide Shells at Elder Orin on Sundial Isle.',
    description: 'Crisp piercing thrust with solid knockback. Ideal first weapon for fending off Shadow Wraiths.',
    damage: 2,
    range: 46,
    cooldown: 0.46,
    style: 'thrust',
    color: '#5bc0be',
    shellCost: 4,
  },
  gale_boots: {
    id: 'gale_boots',
    name: 'Gale-Kick Boots',
    sourceItem: 'Swift Harbor Sandals',
    howToUnlock: 'Buy Swift Harbor Sandals (6 Shells) from Elder Orin.',
    description: 'Burst-lunge kick that darts through danger with brief dodge frames while striking foes.',
    damage: 2,
    range: 42,
    cooldown: 0.42,
    style: 'dash',
    color: '#87e5e0',
  },
  brass_cutlass: {
    id: 'brass_cutlass',
    name: 'Keeper’s Brass Cutlass',
    sourceItem: 'Harbor Storm Letters',
    howToUnlock: 'Complete Elder Orin’s "Missing Harbor Letters" quest.',
    description: 'Balanced, fast curved saber with wide horizontal arc that punishes rushing enemies.',
    damage: 3,
    range: 48,
    cooldown: 0.44,
    style: 'slash',
    color: '#f5b041',
  },
  solar_rod: {
    id: 'solar_rod',
    name: 'Solar Flare Rod',
    sourceItem: 'Golden Lantern Charm',
    howToUnlock: 'Buy Golden Lantern Charm (8 Shells) from Elder Orin.',
    description: 'Fires blazing sun-ember bolts across distance so you can kite armored beasts safely.',
    damage: 2,
    range: 138,
    cooldown: 0.62,
    style: 'projectile',
    color: '#ff9f43',
  },
  briar_scythe: {
    id: 'briar_scythe',
    name: 'Briar-Glass Scythe',
    sourceItem: 'Greenhouse Sea-Glass',
    howToUnlock: 'Complete Flora’s "Greenhouse Sea-Glass" quest on Botanical Isle.',
    description: 'Sweeping 360° emerald-glass cleave that slices nearby enemies and slows their chase.',
    damage: 3,
    range: 52,
    cooldown: 0.65,
    style: 'cleave',
    color: '#52c47c',
    slowSec: 2.2,
  },
  echo_hammer: {
    id: 'echo_hammer',
    name: 'Echo Bell-Hammer',
    sourceItem: 'Driftwood Tuning Keys',
    howToUnlock: 'Complete Soren’s "The Driftwood Song" quest on Pavilion Islet.',
    description: 'Heavy bronze shockwave slam that crushes Tide-Husk armor and stuns foes.',
    damage: 4,
    range: 54,
    cooldown: 0.82,
    style: 'slam',
    color: '#f075a8',
    armorPiercing: true,
    stunSec: 1.35,
  },
  sun_prism: {
    id: 'sun_prism',
    name: 'Sun-Beam Prism',
    sourceItem: 'Lost Brass Lenses',
    howToUnlock: 'Complete Nyx’s "Lost Brass Lenses" quest on Observatory Crag.',
    description: 'Fires a piercing starlight lance straight through armor and bosses at long range.',
    damage: 4,
    range: 165,
    cooldown: 0.88,
    style: 'beam',
    color: '#b794f4',
    armorPiercing: true,
  },
};

export const LETTER_RECIPIENTS: NpcId[] = ['barnaby', 'taro', 'kael'];

export const SIDE_QUESTS: Record<SideQuestId, SideQuestDefinition> = {
  harbor_letters: {
    id: 'harbor_letters',
    title: 'Missing Harbor Letters',
    category: 'Delivery',
    giverId: 'orin',
    summary: 'Deliver Elder Orin’s storm notices to Capt. Barnaby, Chef Taro, and Kael the Bellsmith.',
    targetCount: 3,
    rewardShells: 6,
    rewardWeaponId: 'brass_cutlass',
    rewardNote: '+6 Shells & Brass Cutlass',
  },
  lost_lenses: {
    id: 'lost_lenses',
    title: 'Lost Brass Lenses',
    category: 'Relic Hunt',
    giverId: 'nyx',
    summary: 'Recover 3 telescope lenses across Botanical Isle, Angler’s Atoll, and Coral Cay.',
    targetCount: 3,
    rewardShells: 5,
    rewardWeaponId: 'sun_prism',
    rewardNote: '+5 Shells, Spyglass Radar & Sun-Beam Prism',
  },
  sea_glass: {
    id: 'sea_glass',
    title: 'Greenhouse Sea-Glass',
    category: 'Relic Hunt',
    giverId: 'flora',
    summary: 'Gather 4 emerald Sea-Glass shards along the beaches of the outer islands.',
    targetCount: 4,
    rewardShells: 5,
    rewardWeaponId: 'briar_scythe',
    rewardNote: '+5 Shells & Briar-Glass Scythe',
  },
  driftwood_song: {
    id: 'driftwood_song',
    title: 'The Driftwood Song',
    category: 'Relic Hunt',
    giverId: 'soren',
    summary: 'Find 3 Driftwood Tuning Keys on Clockwork Isle, Hearthstone Isle, and Angler’s Atoll.',
    targetCount: 3,
    rewardShells: 5,
    rewardWeaponId: 'echo_hammer',
    rewardNote: '+5 Shells & Echo Bell-Hammer',
  },
  eclipse_bounty: {
    id: 'eclipse_bounty',
    title: 'Eclipse Bounty',
    category: 'Combat',
    giverId: 'vane',
    summary: 'Arm yourself with any weapon and slay 3 hostile Eclipse creatures patrolling the outer islands.',
    targetCount: 3,
    rewardShells: 10,
    rewardNote: '+10 Tide Shells',
  },
  grandmaster_trial: {
    id: 'grandmaster_trial',
    title: 'Artisan High-Score Trial',
    category: 'Mastery',
    giverId: 'mira',
    summary: 'Score 400+ points in at least 3 different islander craft mini-games.',
    targetCount: 3,
    rewardShells: 10,
    rewardNote: '+10 Tide Shells',
  },
  archipelago_chart: {
    id: 'archipelago_chart',
    title: 'Archipelago Voyager',
    category: 'Voyage',
    giverId: 'veyra',
    summary: 'Sail, walk bridges, or fly the Sky-Chopper to chart all 12 islands, including the two far isolated reaches.',
    targetCount: 12,
    rewardShells: 14,
    rewardNote: '+14 Tide Shells',
  },
  corsair_hunt: {
    id: 'corsair_hunt',
    title: 'Slay the Dread Corsair',
    category: 'Boss Hunt',
    giverId: 'kael',
    summary: 'Bring a strong weapon to Stormwatch Reef and defeat the armored Dread Corsair boss.',
    targetCount: 1,
    rewardShells: 15,
    rewardNote: '+15 Tide Shells',
  },
};

// 1 Central Island + 3 Bridged Isles + 6 Outer Isles + 2 Far Isolated Deep-Sea Reaches = 12 Irregular Islands!
export const ISLANDS: IslandDefinition[] = [
  {
    id: 'central',
    name: 'Sundial Isle',
    subtitle: 'Central Sanctuary & Great Lighthouse',
    isCentral: true,
    bounds: { x1: 47, y1: 31, x2: 69, y2: 53 },
    dockTile: { x: 58, y: 52 },
    waterBerthTile: { x: 58, y: 55 },
    arrivalTile: { x: 58, y: 50 },
    helipadTile: { x: 64, y: 46 },
    hasBridge: true,
    boatCost: 1,
    heliCost: HELICOPTER_CHARTER_COST,
    danger: 'Safe',
    npcId: 'orin',
  },
  // 3 CLOSE BRIDGED ISLANDS (Varied shapes: Crescent, L-Headland, Comma Peninsula)
  {
    id: 'pavilion',
    name: 'Pavilion Islet',
    subtitle: 'North Bridge · Wind-Chime Crescent',
    isCentral: false,
    bounds: { x1: 50, y1: 14, x2: 66, y2: 25 },
    dockTile: { x: 53, y: 24 },
    waterBerthTile: { x: 52, y: 27 },
    arrivalTile: { x: 53, y: 22 },
    helipadTile: { x: 62, y: 19 },
    hasBridge: true,
    boatCost: 1,
    heliCost: HELICOPTER_CHARTER_COST,
    danger: 'Low',
    npcId: 'soren',
    shardId: 'echo',
  },
  {
    id: 'clockwork',
    name: 'Clockwork Isle',
    subtitle: 'West Bridge · Brass L-Headland',
    isCentral: false,
    bounds: { x1: 23, y1: 32, x2: 39, y2: 47 },
    dockTile: { x: 37, y: 45 },
    waterBerthTile: { x: 40, y: 47 },
    arrivalTile: { x: 35, y: 45 },
    helipadTile: { x: 26, y: 43 },
    hasBridge: true,
    boatCost: 1,
    heliCost: HELICOPTER_CHARTER_COST,
    danger: 'Low',
    npcId: 'mira',
    shardId: 'brass',
  },
  {
    id: 'hearthstone',
    name: 'Hearthstone Isle',
    subtitle: 'East Bridge · Lantern Cove',
    isCentral: false,
    bounds: { x1: 77, y1: 34, x2: 94, y2: 47 },
    dockTile: { x: 79, y: 45 },
    waterBerthTile: { x: 76, y: 48 },
    arrivalTile: { x: 81, y: 45 },
    helipadTile: { x: 89, y: 42 },
    hasBridge: true,
    boatCost: 1,
    heliCost: HELICOPTER_CHARTER_COST,
    danger: 'Low',
    npcId: 'taro',
    shardId: 'hearth',
  },
  // 6 OUTER ISLANDS (Organic, non-rectangular shapes separated by ocean)
  {
    id: 'botanical',
    name: 'Botanical Isle',
    subtitle: 'NW Clover Grove · Glasshouse Gardens',
    isCentral: false,
    bounds: { x1: 18, y1: 10, x2: 36, y2: 25 },
    dockTile: { x: 32, y: 23 },
    waterBerthTile: { x: 34, y: 26 },
    arrivalTile: { x: 32, y: 21 },
    helipadTile: { x: 22, y: 20 },
    hasBridge: false,
    boatCost: 2,
    heliCost: HELICOPTER_CHARTER_COST,
    danger: 'Moderate',
    npcId: 'flora',
    shardId: 'grove',
  },
  {
    id: 'observatory',
    name: 'Observatory Crag',
    subtitle: 'NE Jagged Ridge · Starlight Cliffs',
    isCentral: false,
    bounds: { x1: 77, y1: 12, x2: 95, y2: 25 },
    dockTile: { x: 81, y: 23 },
    waterBerthTile: { x: 79, y: 26 },
    arrivalTile: { x: 81, y: 21 },
    helipadTile: { x: 90, y: 20 },
    hasBridge: false,
    boatCost: 2,
    heliCost: HELICOPTER_CHARTER_COST,
    danger: 'Moderate',
    npcId: 'nyx',
    shardId: 'star',
  },
  {
    id: 'tideforge',
    name: 'Tideforge Isle',
    subtitle: 'SW Anvil Cape · Bellsmith Cove',
    isCentral: false,
    bounds: { x1: 22, y1: 56, x2: 38, y2: 71 },
    dockTile: { x: 34, y: 58 },
    waterBerthTile: { x: 37, y: 55 },
    arrivalTile: { x: 34, y: 60 },
    helipadTile: { x: 25, y: 66 },
    hasBridge: false,
    boatCost: 2,
    heliCost: HELICOPTER_CHARTER_COST,
    danger: 'High',
    npcId: 'kael',
    shardId: 'forge',
  },
  {
    id: 'anglers',
    name: 'Angler’s Atoll',
    subtitle: 'South Horseshoe Shoal · Cedar Pier',
    isCentral: false,
    bounds: { x1: 44, y1: 60, x2: 58, y2: 73 },
    dockTile: { x: 50, y: 61 },
    waterBerthTile: { x: 50, y: 58 },
    arrivalTile: { x: 50, y: 63 },
    helipadTile: { x: 54, y: 66 },
    hasBridge: false,
    boatCost: 1,
    heliCost: HELICOPTER_CHARTER_COST,
    danger: 'Moderate',
    npcId: 'barnaby',
    shardId: 'tide',
  },
  {
    id: 'stormwatch',
    name: 'Stormwatch Reef',
    subtitle: 'South-East Bastion · Corsair Territory',
    isCentral: false,
    bounds: { x1: 63, y1: 59, x2: 79, y2: 72 },
    dockTile: { x: 67, y: 60 },
    waterBerthTile: { x: 66, y: 57 },
    arrivalTile: { x: 67, y: 62 },
    helipadTile: { x: 74, y: 68 },
    hasBridge: false,
    boatCost: 3,
    heliCost: HELICOPTER_CHARTER_COST,
    danger: 'Extreme',
    npcId: 'vane',
  },
  {
    id: 'coral',
    name: 'Coral Cay',
    subtitle: 'SE Twin-Lagoon Shoal · Reef Charting',
    isCentral: false,
    bounds: { x1: 84, y1: 55, x2: 99, y2: 69 },
    dockTile: { x: 86, y: 57 },
    waterBerthTile: { x: 83, y: 55 },
    arrivalTile: { x: 86, y: 59 },
    helipadTile: { x: 94, y: 64 },
    hasBridge: false,
    boatCost: 2,
    heliCost: HELICOPTER_CHARTER_COST,
    danger: 'High',
    npcId: 'veyra',
    shardId: 'reef',
  },
  // 2 FAR ISOLATED DEEP-SEA ISLANDS (Distant voyages — Helicopter shines!)
  {
    id: 'driftwood_shoal',
    name: 'Sunken Driftwood Atoll',
    subtitle: 'Far SW Isolated Sandbar · Shipwreck Cache',
    isCentral: false,
    isFarIsolated: true,
    bounds: { x1: 3, y1: 59, x2: 14, y2: 78 },
    dockTile: { x: 12, y: 65 },
    waterBerthTile: { x: 15, y: 65 },
    arrivalTile: { x: 10, y: 65 },
    helipadTile: { x: 7, y: 72 },
    hasBridge: false,
    boatCost: 4,
    heliCost: HELICOPTER_CHARTER_COST,
    danger: 'High',
  },
  {
    id: 'solstice_spire',
    name: 'Solstice Spire',
    subtitle: 'Far NE Isolated Crag · Deep-Sea Monolith',
    isCentral: false,
    isFarIsolated: true,
    bounds: { x1: 104, y1: 5, x2: 116, y2: 22 },
    dockTile: { x: 106, y: 17 },
    waterBerthTile: { x: 103, y: 18 },
    arrivalTile: { x: 108, y: 17 },
    helipadTile: { x: 111, y: 17 },
    hasBridge: false,
    boatCost: 5,
    heliCost: HELICOPTER_CHARTER_COST,
    danger: 'Extreme',
  },
];

export const ISLAND_BY_ID: Record<IslandId, IslandDefinition> = Object.fromEntries(
  ISLANDS.map((isl) => [isl.id, isl])
) as Record<IslandId, IslandDefinition>;

// Organic land ownership map built alongside tile terrain so getIslandAtTile matches true coastlines!
interface SculptBlob {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  subtract?: boolean;
  warpAmp?: number;
  warpFreq?: number;
  phase?: number;
}

const ISLAND_SHAPES: Record<IslandId, { interior: TileType; blobs: SculptBlob[] }> = {
  central: {
    interior: 'grass',
    blobs: [
      { cx: 58, cy: 42, rx: 10.5, ry: 9.8, warpAmp: 0.08, warpFreq: 5, phase: 0.4 },
      { cx: 58.5, cy: 35, rx: 6.2, ry: 4.5 }, // Lighthouse northern headland
      { cx: 65, cy: 46.5, rx: 4.6, ry: 4.2 }, // SE Helipad promontory
      { cx: 50, cy: 43, rx: 3.8, ry: 4.5 }, // West bridge approach
      { cx: 58, cy: 50.5, rx: 4.2, ry: 3.0 }, // South ferry cape
      { cx: 50, cy: 50, rx: 3.4, ry: 3.2, subtract: true }, // Curved SW bay
      { cx: 66.5, cy: 34.5, rx: 3.0, ry: 2.8, subtract: true }, // NE harbor inlet
    ],
  },
  pavilion: {
    interior: 'grass',
    blobs: [
      { cx: 58, cy: 19, rx: 8.2, ry: 4.6, warpAmp: 0.1, warpFreq: 4, phase: 1.1 },
      { cx: 52.5, cy: 22.5, rx: 3.5, ry: 2.8 }, // Western crescent horn (dock)
      { cx: 63.5, cy: 20.5, rx: 3.4, ry: 3.2 }, // Eastern crescent horn (helipad)
      { cx: 58, cy: 24.2, rx: 2.8, ry: 1.8, subtract: true }, // Crescent southern cove (bridge flanks it cleanly)
    ],
  },
  clockwork: {
    interior: 'grass',
    blobs: [
      { cx: 31, cy: 38.5, rx: 7.5, ry: 5.5, warpAmp: 0.09, warpFreq: 3, phase: 0.7 }, // Upper workshop plateau
      { cx: 27, cy: 43.5, rx: 4.5, ry: 4.2 }, // SW helipad peninsula
      { cx: 36, cy: 43, rx: 3.6, ry: 4.2 }, // SE dock & bridge arm
      { cx: 23.5, cy: 33.5, rx: 3.0, ry: 2.6, subtract: true }, // Jagged NW cove
      { cx: 32.5, cy: 46.5, rx: 2.6, ry: 2.0, subtract: true }, // South inlet
    ],
  },
  hearthstone: {
    interior: 'grass',
    blobs: [
      { cx: 85, cy: 40, rx: 8.0, ry: 5.2, warpAmp: 0.1, warpFreq: 4, phase: 2.2 },
      { cx: 90, cy: 43.5, rx: 4.4, ry: 4.0 }, // SE bakery meadow
      { cx: 80.5, cy: 43.5, rx: 3.6, ry: 3.4 }, // SW dock spit
      { cx: 88, cy: 34.2, rx: 3.4, ry: 2.2, subtract: true }, // North crescent bay
    ],
  },
  botanical: {
    interior: 'grass',
    blobs: [
      // Triple-lobe clover island!
      { cx: 27, cy: 16.5, rx: 6.4, ry: 5.2 },
      { cx: 22.5, cy: 19.5, rx: 4.8, ry: 4.4 }, // SW grove lobe
      { cx: 32, cy: 20.5, rx: 4.5, ry: 4.2 }, // SE pier lobe
      { cx: 29, cy: 13.5, rx: 5.2, ry: 3.4 }, // North greenhouse ridge
      { cx: 21, cy: 12.2, rx: 3.0, ry: 2.6, subtract: true },
      { cx: 27.5, cy: 24.0, rx: 3.2, ry: 2.2, subtract: true }, // Southern clover notch
    ],
  },
  observatory: {
    interior: 'grass',
    blobs: [
      // Jagged angular sea-crag
      { cx: 86, cy: 18, rx: 7.4, ry: 5.2, warpAmp: 0.12, warpFreq: 5, phase: 1.7 },
      { cx: 91, cy: 19.5, rx: 4.4, ry: 4.2 },
      { cx: 81.5, cy: 21, rx: 4.2, ry: 3.8 },
      { cx: 92, cy: 14, rx: 3.8, ry: 2.8 },
      { cx: 80, cy: 13.5, rx: 3.4, ry: 2.8, subtract: true },
    ],
  },
  tideforge: {
    interior: 'grass',
    blobs: [
      // Anvil-shaped volcanic cape
      { cx: 30, cy: 63.5, rx: 7.2, ry: 5.6, warpAmp: 0.09, warpFreq: 4, phase: 0.3 },
      { cx: 25.5, cy: 66.5, rx: 4.2, ry: 3.8 }, // Helipad heel
      { cx: 34.5, cy: 60.5, rx: 3.8, ry: 3.6 }, // NE pier horn
      { cx: 24.5, cy: 59.5, rx: 3.5, ry: 3.0 }, // NW forge bluff
      { cx: 36, cy: 68.5, rx: 3.2, ry: 2.6, subtract: true },
    ],
  },
  anglers: {
    interior: 'grass',
    blobs: [
      // Horseshoe fishing atoll curving around a deep pier bay
      { cx: 51, cy: 65, rx: 6.8, ry: 5.0, warpAmp: 0.08, warpFreq: 4, phase: 2.5 },
      { cx: 54.5, cy: 67.5, rx: 4.0, ry: 3.8 },
      { cx: 47, cy: 67, rx: 3.6, ry: 4.0 },
      { cx: 46, cy: 71.5, rx: 2.6, ry: 2.2, subtract: true },
    ],
  },
  stormwatch: {
    interior: 'cobble',
    blobs: [
      // Jagged crescent bastion
      { cx: 71, cy: 65, rx: 7.6, ry: 5.4, warpAmp: 0.11, warpFreq: 6, phase: 0.9 },
      { cx: 75, cy: 68.5, rx: 4.2, ry: 3.6 },
      { cx: 67, cy: 62.5, rx: 3.8, ry: 3.6 },
      { cx: 76.5, cy: 60.5, rx: 3.2, ry: 2.6, subtract: true },
    ],
  },
  coral: {
    interior: 'sand',
    blobs: [
      // Twin-lagoon curved coral shoal
      { cx: 91.5, cy: 62, rx: 7.4, ry: 5.6, warpAmp: 0.1, warpFreq: 5, phase: 1.5 },
      { cx: 95, cy: 65, rx: 4.2, ry: 3.8 },
      { cx: 87, cy: 59, rx: 3.8, ry: 3.5 },
      { cx: 96, cy: 56.5, rx: 3.0, ry: 2.5, subtract: true },
      { cx: 86, cy: 67.5, rx: 3.0, ry: 2.6, subtract: true },
    ],
  },
  // FAR ISOLATED #11: Elongated S-curved driftwood sandbar far to the WSW
  driftwood_shoal: {
    interior: 'sand',
    blobs: [
      { cx: 9.5, cy: 65, rx: 4.5, ry: 5.0, warpAmp: 0.1, warpFreq: 4, phase: 0.6 },
      { cx: 7.5, cy: 72.5, rx: 4.4, ry: 4.6, warpAmp: 0.08, warpFreq: 3, phase: 1.8 },
      { cx: 8.5, cy: 68.8, rx: 3.6, ry: 3.8 },
      { cx: 4.2, cy: 62, rx: 2.5, ry: 2.8, subtract: true },
      { cx: 13.0, cy: 74.5, rx: 2.6, ry: 2.6, subtract: true },
    ],
  },
  // FAR ISOLATED #12: Sharp volcanic monolith crag far to the ENE
  solstice_spire: {
    interior: 'cobble',
    blobs: [
      { cx: 110, cy: 13.5, rx: 5.6, ry: 6.4, warpAmp: 0.13, warpFreq: 5, phase: 2.1 },
      { cx: 111.5, cy: 18, rx: 4.4, ry: 3.6 },
      { cx: 107.5, cy: 16.5, rx: 3.6, ry: 3.0 },
      { cx: 114.5, cy: 8.5, rx: 2.6, ry: 2.4, subtract: true },
      { cx: 105.0, cy: 8.5, rx: 2.4, ry: 2.5, subtract: true },
    ],
  },
};

function pointInBlob(x: number, y: number, b: SculptBlob): boolean {
  const dx = (x - b.cx) / b.rx;
  const dy = (y - b.cy) / b.ry;
  let dist = Math.hypot(dx, dy);
  if (b.warpAmp && b.warpFreq) {
    const ang = Math.atan2(dy, dx);
    dist += Math.sin(ang * b.warpFreq + (b.phase ?? 0)) * b.warpAmp;
  }
  return dist <= 1.0;
}

const TILE_ISLAND_OWNER: (IslandId | null)[][] = Array.from({ length: MAP_HEIGHT }, () =>
  Array.from({ length: MAP_WIDTH }, () => null)
);

export function getIslandAtTile(tx: number, ty: number): IslandId | null {
  if (tx >= 0 && ty >= 0 && tx < MAP_WIDTH && ty < MAP_HEIGHT) {
    const direct = TILE_ISLAND_OWNER[ty][tx];
    if (direct) return direct;
  }
  for (const isl of ISLANDS) {
    if (
      tx >= isl.bounds.x1 - 1 &&
      tx <= isl.bounds.x2 + 1 &&
      ty >= isl.bounds.y1 - 1 &&
      ty <= isl.bounds.y2 + 1
    ) {
      return isl.id;
    }
  }
  return null;
}

export const SOLID_TILES: ReadonlySet<TileType> = new Set<TileType>([
  'deep_water',
  'shallow_water',
  'cliff',
  'wall',
  'roof_red',
  'roof_blue',
  'roof_brass',
  'roof_green',
  'lighthouse_base',
]);

function buildArchipelagoTiles(): TileType[][] {
  const grid: TileType[][] = Array.from({ length: MAP_HEIGHT }, () =>
    Array.from({ length: MAP_WIDTH }, () => 'deep_water' as TileType)
  );

  const setTile = (x: number, y: number, t: TileType, owner?: IslandId) => {
    if (x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT) {
      grid[y][x] = t;
      if (owner) TILE_ISLAND_OWNER[y][x] = owner;
    }
  };

  const fillRect = (x1: number, y1: number, x2: number, y2: number, t: TileType, owner?: IslandId) => {
    for (let y = y1; y <= y2; y++) {
      for (let x = x1; x <= x2; x++) {
        setTile(x, y, t, owner);
      }
    }
  };

  // 1. Sculpt each of the 12 organic irregular islands
  const landMask: (IslandId | null)[][] = Array.from({ length: MAP_HEIGHT }, () =>
    Array.from({ length: MAP_WIDTH }, () => null)
  );

  for (const isl of ISLANDS) {
    const shape = ISLAND_SHAPES[isl.id];
    const pad = 4;
    const minX = Math.max(1, isl.bounds.x1 - pad);
    const maxX = Math.min(MAP_WIDTH - 2, isl.bounds.x2 + pad);
    const minY = Math.max(1, isl.bounds.y1 - pad);
    const maxY = Math.min(MAP_HEIGHT - 2, isl.bounds.y2 + pad);

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        let inside = false;
        for (const b of shape.blobs) {
          if (!b.subtract && pointInBlob(x, y, b)) {
            inside = true;
          }
        }
        if (inside) {
          for (const b of shape.blobs) {
            if (b.subtract && pointInBlob(x, y, b)) {
              inside = false;
              break;
            }
          }
        }
        if (inside) {
          landMask[y][x] = isl.id;
          TILE_ISLAND_OWNER[y][x] = isl.id;
        }
      }
    }
  }

  // 2. Paint shallow water halos around organic coastlines & sand/interior tiles
  for (let y = 1; y < MAP_HEIGHT - 1; y++) {
    for (let x = 1; x < MAP_WIDTH - 1; x++) {
      const owner = landMask[y][x];
      if (!owner) {
        // Check if within 2 tiles of any land -> shallow_water
        let nearLand = false;
        for (let dy = -2; dy <= 2 && !nearLand; dy++) {
          for (let dx = -2; dx <= 2 && !nearLand; dx++) {
            if (dx * dx + dy * dy > 5) continue;
            const ny = y + dy;
            const nx = x + dx;
            if (ny >= 0 && ny < MAP_HEIGHT && nx >= 0 && nx < MAP_WIDTH && landMask[ny][nx]) {
              nearLand = true;
            }
          }
        }
        if (nearLand) {
          grid[y][x] = 'shallow_water';
        }
        continue;
      }

      // Edge tile bordering water becomes sandy coast; interior tiles get island biome!
      const isEdge =
        !landMask[y - 1][x] ||
        !landMask[y + 1][x] ||
        !landMask[y][x - 1] ||
        !landMask[y][x + 1];
      const interior = ISLAND_SHAPES[owner].interior;
      grid[y][x] = isEdge ? 'sand' : interior;
    }
  }

  // 3. Decorative uninhabited sea-stacks & tiny reef skerries in open ocean for visual variety
  const seaStacks = [
    { x: 43, y: 16 },
    { x: 71, y: 24 },
    { x: 14, y: 36 },
    { x: 102, y: 41 },
    { x: 41, y: 76 },
    { x: 96, y: 75 },
    { x: 16, y: 49 },
    { x: 100, y: 27 },
  ];
  for (const st of seaStacks) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (grid[st.y + dy]?.[st.x + dx] === 'deep_water') {
          grid[st.y + dy][st.x + dx] = 'shallow_water';
        }
      }
    }
    grid[st.y][st.x] = 'cliff';
  }

  // 4. Central Sundial Isle Plaza & Lighthouse Sanctuary
  fillRect(53, 36, 63, 49, 'cobble', 'central');
  fillRect(56, 34, 61, 35, 'lighthouse_base', 'central');
  fillRect(55, 36, 62, 38, 'cobble', 'central');
  fillRect(53, 41, 54, 42, 'flowers', 'central');
  fillRect(62, 41, 63, 42, 'flowers', 'central');
  fillRect(53, 46, 54, 47, 'flowers', 'central');
  // Avenues to North, West, East bridges and South Ferry Pier
  fillRect(57, 32, 60, 34, 'cobble', 'central');
  fillRect(48, 41, 53, 42, 'cobble', 'central');
  fillRect(63, 41, 68, 42, 'cobble', 'central');
  fillRect(57, 49, 59, 51, 'cobble', 'central');

  // 5. Three Timber Bridges connecting Central Isle to the 3 close islands
  fillRect(58, 22, 59, 32, 'bridge'); // North Bridge -> Pavilion Islet
  fillRect(38, 41, 48, 42, 'bridge'); // West Bridge -> Clockwork Isle
  fillRect(68, 41, 78, 42, 'bridge'); // East Bridge -> Hearthstone Isle

  // 6. Landmark Architecture on every island
  // Pavilion Islet
  fillRect(55, 17, 61, 22, 'cobble', 'pavilion');
  fillRect(53, 18, 54, 19, 'flowers', 'pavilion');
  fillRect(62, 16, 63, 17, 'flowers', 'pavilion');

  // Clockwork Isle
  fillRect(27, 35, 31, 36, 'roof_brass', 'clockwork');
  fillRect(27, 37, 31, 37, 'wall', 'clockwork');
  fillRect(26, 38, 37, 42, 'cobble', 'clockwork');
  fillRect(33, 35, 35, 36, 'flowers', 'clockwork');

  // Hearthstone Isle
  fillRect(85, 36, 89, 37, 'roof_red', 'hearthstone');
  fillRect(85, 38, 89, 38, 'wall', 'hearthstone');
  fillRect(79, 39, 89, 43, 'cobble', 'hearthstone');
  fillRect(81, 37, 83, 38, 'flowers', 'hearthstone');

  // Botanical Isle
  fillRect(25, 13, 29, 14, 'roof_green', 'botanical');
  fillRect(25, 15, 29, 15, 'wall', 'botanical');
  fillRect(22, 17, 32, 20, 'flowers', 'botanical');
  fillRect(25, 16, 31, 21, 'cobble', 'botanical');

  // Observatory Crag
  fillRect(84, 14, 90, 14, 'cliff', 'observatory');
  fillRect(91, 14, 91, 18, 'cliff', 'observatory');
  fillRect(81, 16, 89, 21, 'cobble', 'observatory');
  fillRect(81, 15, 83, 16, 'flowers', 'observatory');

  // Tideforge Isle
  fillRect(25, 60, 29, 61, 'roof_blue', 'tideforge');
  fillRect(25, 62, 29, 62, 'wall', 'tideforge');
  fillRect(26, 63, 34, 67, 'cobble', 'tideforge');
  setTile(24, 65, 'tide_pool', 'tideforge');

  // Angler's Atoll
  fillRect(49, 63, 52, 71, 'wood_pier', 'anglers');
  fillRect(47, 63, 54, 66, 'cobble', 'anglers');
  setTile(46, 66, 'tide_pool', 'anglers');

  // Stormwatch Reef
  fillRect(66, 61, 75, 61, 'cliff', 'stormwatch');
  setTile(67, 61, 'cobble', 'stormwatch'); // Breach gate from ferry dock
  setTile(68, 61, 'cobble', 'stormwatch');
  fillRect(66, 62, 75, 68, 'cobble', 'stormwatch');

  // Coral Cay
  fillRect(89, 59, 95, 64, 'grass', 'coral');
  fillRect(88, 60, 94, 63, 'cobble', 'coral');
  setTile(87, 63, 'tide_pool', 'coral');
  setTile(96, 61, 'tide_pool', 'coral');

  // Far Isolated #11: Sunken Driftwood Atoll
  fillRect(7, 64, 11, 72, 'sand', 'driftwood_shoal');
  fillRect(8, 66, 10, 70, 'grass', 'driftwood_shoal');
  setTile(7, 68, 'tide_pool', 'driftwood_shoal');
  setTile(9, 74, 'tide_pool', 'driftwood_shoal');

  // Far Isolated #12: Solstice Spire
  fillRect(108, 8, 112, 9, 'cliff', 'solstice_spire');
  fillRect(107, 11, 113, 18, 'cobble', 'solstice_spire');
  setTile(109, 10, 'flowers', 'solstice_spire');
  setTile(113, 14, 'tide_pool', 'solstice_spire');

  // 7. Stamp Ferry Wood Piers, guaranteed walkable Dock<->Arrival connectors, Water Berths, and Helipads
  for (const isl of ISLANDS) {
    // Ensure waterBerthTile is guaranteed navigable water!
    if (!SOLID_TILES.has(grid[isl.waterBerthTile.y][isl.waterBerthTile.x])) {
      grid[isl.waterBerthTile.y][isl.waterBerthTile.x] = 'shallow_water';
    }

    setTile(isl.dockTile.x, isl.dockTile.y, 'wood_pier', isl.id);
    setTile(isl.dockTile.x + 1, isl.dockTile.y, 'wood_pier', isl.id);
    setTile(isl.arrivalTile.x, isl.arrivalTile.y, 'cobble', isl.id);

    const minX = Math.min(isl.dockTile.x, isl.arrivalTile.x);
    const maxX = Math.max(isl.dockTile.x, isl.arrivalTile.x);
    const minY = Math.min(isl.dockTile.y, isl.arrivalTile.y);
    const maxY = Math.max(isl.dockTile.y, isl.arrivalTile.y);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        setTile(x, y, 'wood_pier', isl.id);
      }
    }

    // 2x2 Helipad guaranteed walkable & connected
    setTile(isl.helipadTile.x, isl.helipadTile.y, 'helipad', isl.id);
    setTile(isl.helipadTile.x + 1, isl.helipadTile.y, 'helipad', isl.id);
    setTile(isl.helipadTile.x, isl.helipadTile.y + 1, 'helipad', isl.id);
    setTile(isl.helipadTile.x + 1, isl.helipadTile.y + 1, 'helipad', isl.id);
  }

  return grid;
}

export const WORLD_TILES: TileType[][] = buildArchipelagoTiles();

// Pip spawns in Central Sundial Isle Plaza
export const PLAYER_SPAWN_TILE = { x: 58, y: 44 };

// Great Lighthouse Pedestal on Central Sundial Isle
export const LIGHTHOUSE_PEDESTAL = { x: 58.5, y: 37 };

export const NPCS: NpcDefinition[] = [
  {
    id: 'orin',
    name: 'Elder Orin',
    role: 'Lighthouse Keeper & Armorer',
    islandId: 'central',
    x: 61,
    y: 38,
    facing: 'down',
    accentColor: '#f5b041',
    voicePitch: 205,
    landmark: 'Sundial Isle Sanctuary',
  },
  {
    id: 'soren',
    name: 'Soren',
    role: 'Harbor Bard',
    islandId: 'pavilion',
    x: 58,
    y: 19,
    facing: 'down',
    shardId: 'echo',
    miniGameId: 'chimes',
    accentColor: '#f075a8',
    voicePitch: 330,
    landmark: 'Pavilion Islet (North Bridge)',
  },
  {
    id: 'mira',
    name: 'Mira',
    role: 'Master Clockmaker',
    islandId: 'clockwork',
    x: 31,
    y: 40,
    facing: 'right',
    shardId: 'brass',
    miniGameId: 'clockwork',
    accentColor: '#f5b041',
    voicePitch: 360,
    landmark: 'Clockwork Isle (West Bridge)',
  },
  {
    id: 'taro',
    name: 'Chef Taro',
    role: 'Lantern Baker',
    islandId: 'hearthstone',
    x: 85,
    y: 40,
    facing: 'left',
    shardId: 'hearth',
    miniGameId: 'bakery',
    accentColor: '#e86f51',
    voicePitch: 265,
    landmark: 'Hearthstone Isle (East Bridge)',
  },
  {
    id: 'flora',
    name: 'Flora',
    role: 'Harbor Botanist',
    islandId: 'botanical',
    x: 27,
    y: 17,
    facing: 'down',
    shardId: 'grove',
    miniGameId: 'garden',
    accentColor: '#52c47c',
    voicePitch: 345,
    landmark: 'Botanical Isle (NW Ferry)',
  },
  {
    id: 'nyx',
    name: 'Nyx',
    role: 'Cliff Astronomer',
    islandId: 'observatory',
    x: 86,
    y: 18,
    facing: 'left',
    shardId: 'star',
    miniGameId: 'meteor',
    accentColor: '#b794f4',
    voicePitch: 315,
    landmark: 'Observatory Crag (NE Ferry)',
  },
  {
    id: 'kael',
    name: 'Kael',
    role: 'Tideforge Bellsmith',
    islandId: 'tideforge',
    x: 29,
    y: 63,
    facing: 'right',
    shardId: 'forge',
    miniGameId: 'forge',
    accentColor: '#f08c3a',
    voicePitch: 175,
    landmark: 'Tideforge Isle (SW Ferry)',
  },
  {
    id: 'barnaby',
    name: 'Capt. Barnaby',
    role: 'Harbor Angler',
    islandId: 'anglers',
    x: 51,
    y: 68,
    facing: 'up',
    shardId: 'tide',
    miniGameId: 'fishing',
    accentColor: '#5bc0be',
    voicePitch: 155,
    landmark: 'Angler’s Atoll (South Ferry)',
  },
  {
    id: 'vane',
    name: 'Warden Vane',
    role: 'Stormwatch Veteran',
    islandId: 'stormwatch',
    x: 67,
    y: 64,
    facing: 'right',
    accentColor: '#ef5350',
    voicePitch: 160,
    landmark: 'Stormwatch Reef (SE Ferry)',
  },
  {
    id: 'veyra',
    name: 'Veyra',
    role: 'Reef Cartographer',
    islandId: 'coral',
    x: 91,
    y: 61,
    facing: 'left',
    shardId: 'reef',
    miniGameId: 'reef',
    accentColor: '#4ea8de',
    voicePitch: 290,
    landmark: 'Coral Cay (SE Ferry)',
  },
];

// 31 Tide Shells (including generous caches on the 2 new Far Isolated Islands!)
export const SHELL_SPAWNS: ShellSpawn[] = [
  // Safe Central Isle starter shells
  { id: 'shell_central_w', islandId: 'central', x: 51, y: 44 },
  { id: 'shell_central_e', islandId: 'central', x: 65, y: 43 },
  { id: 'shell_central_nw', islandId: 'central', x: 52, y: 37 },
  { id: 'shell_central_ne', islandId: 'central', x: 63, y: 37 },
  { id: 'shell_central_s', islandId: 'central', x: 55, y: 49 },
  // 3 Bridged islands
  { id: 'shell_pavilion_w', islandId: 'pavilion', x: 53, y: 19 },
  { id: 'shell_pavilion_e', islandId: 'pavilion', x: 63, y: 17 },
  { id: 'shell_clock_n', islandId: 'clockwork', x: 35, y: 36 },
  { id: 'shell_clock_w', islandId: 'clockwork', x: 25, y: 40 },
  { id: 'shell_hearth_n', islandId: 'hearthstone', x: 81, y: 38 },
  { id: 'shell_hearth_e', islandId: 'hearthstone', x: 91, y: 40 },
  // 6 Outer Boat/Heli islands
  { id: 'shell_botanical_n', islandId: 'botanical', x: 31, y: 15 },
  { id: 'shell_botanical_w', islandId: 'botanical', x: 22, y: 18 },
  { id: 'shell_obs_w', islandId: 'observatory', x: 81, y: 18 },
  { id: 'shell_obs_s', islandId: 'observatory', x: 87, y: 21 },
  { id: 'shell_forge_e', islandId: 'tideforge', x: 34, y: 63 },
  { id: 'shell_forge_s', islandId: 'tideforge', x: 29, y: 67 },
  { id: 'shell_anglers_w', islandId: 'anglers', x: 47, y: 64 },
  { id: 'shell_anglers_pier', islandId: 'anglers', x: 51, y: 70 },
  { id: 'shell_storm_e', islandId: 'stormwatch', x: 75, y: 64 },
  { id: 'shell_coral_n', islandId: 'coral', x: 94, y: 59 },
  { id: 'shell_coral_s', islandId: 'coral', x: 90, y: 65 },
  // Far Isolated #11: Sunken Driftwood Atoll (4 Shipwreck Shells!)
  { id: 'shell_drift_1', islandId: 'driftwood_shoal', x: 9, y: 62 },
  { id: 'shell_drift_2', islandId: 'driftwood_shoal', x: 11, y: 68 },
  { id: 'shell_drift_3', islandId: 'driftwood_shoal', x: 6, y: 70 },
  { id: 'shell_drift_4', islandId: 'driftwood_shoal', x: 9, y: 75 },
  // Far Isolated #12: Solstice Spire (5 Deep-Sea Treasure Shells!)
  { id: 'shell_solstice_1', islandId: 'solstice_spire', x: 111, y: 11 },
  { id: 'shell_solstice_2', islandId: 'solstice_spire', x: 107, y: 13 },
  { id: 'shell_solstice_3', islandId: 'solstice_spire', x: 113, y: 16 },
  { id: 'shell_solstice_4', islandId: 'solstice_spire', x: 109, y: 15 },
  { id: 'shell_solstice_5', islandId: 'solstice_spire', x: 110, y: 19 },
];

// 10 Side Quest Relics across the archipelago
export const QUEST_ITEM_SPAWNS: QuestItemSpawn[] = [
  // Nyx's Lost Brass Lenses -> Sun-Beam Prism
  { id: 'lens_botanical', questId: 'lost_lenses', islandId: 'botanical', kind: 'lens', label: 'Brass Telescope Lens', x: 32, y: 18 },
  { id: 'lens_anglers', questId: 'lost_lenses', islandId: 'anglers', kind: 'lens', label: 'Brass Telescope Lens', x: 54, y: 64 },
  { id: 'lens_coral', questId: 'lost_lenses', islandId: 'coral', kind: 'lens', label: 'Brass Telescope Lens', x: 95, y: 62 },
  // Flora's Greenhouse Sea-Glass -> Briar-Glass Scythe
  { id: 'glass_botanical', questId: 'sea_glass', islandId: 'botanical', kind: 'seaglass', label: 'Emerald Sea-Glass', x: 21, y: 21 },
  { id: 'glass_obs', questId: 'sea_glass', islandId: 'observatory', kind: 'seaglass', label: 'Emerald Sea-Glass', x: 89, y: 16 },
  { id: 'glass_forge', questId: 'sea_glass', islandId: 'tideforge', kind: 'seaglass', label: 'Emerald Sea-Glass', x: 25, y: 64 },
  { id: 'glass_coral', questId: 'sea_glass', islandId: 'coral', kind: 'seaglass', label: 'Emerald Sea-Glass', x: 88, y: 63 },
  // Soren's Driftwood Tuning Keys -> Echo Bell-Hammer
  { id: 'key_clockwork', questId: 'driftwood_song', islandId: 'clockwork', kind: 'tuning_key', label: 'Driftwood Tuning Key', x: 30, y: 43 },
  { id: 'key_hearth', questId: 'driftwood_song', islandId: 'hearthstone', kind: 'tuning_key', label: 'Driftwood Tuning Key', x: 86, y: 44 },
  { id: 'key_anglers', questId: 'driftwood_song', islandId: 'anglers', kind: 'tuning_key', label: 'Driftwood Tuning Key', x: 47, y: 68 },
];

// Roaming Archipelago Enemies (including guardians on the 2 Far Isolated Islands!)
export const ENEMY_SPAWNS: EnemySpawn[] = [
  // Bridged islands
  {
    id: 'wraith_pavilion',
    kind: 'wraith',
    name: 'Eclipse Wraith',
    islandId: 'pavilion',
    x: 62,
    y: 17,
    patrolRadius: 50,
    maxHp: 6,
    speed: 62,
    aggroRadius: 115,
    contactDamage: 1,
    shellReward: 3,
  },
  {
    id: 'wraith_clockwork',
    kind: 'wraith',
    name: 'Gear-Shade Wraith',
    islandId: 'clockwork',
    x: 26,
    y: 38,
    patrolRadius: 48,
    maxHp: 6,
    speed: 62,
    aggroRadius: 115,
    contactDamage: 1,
    shellReward: 3,
  },
  {
    id: 'wraith_hearthstone',
    kind: 'wraith',
    name: 'Cinder Wraith',
    islandId: 'hearthstone',
    x: 90,
    y: 39,
    patrolRadius: 48,
    maxHp: 6,
    speed: 62,
    aggroRadius: 115,
    contactDamage: 1,
    shellReward: 3,
  },
  // Outer islands
  {
    id: 'crab_botanical',
    kind: 'husk_crab',
    name: 'Tide-Husk Crab',
    islandId: 'botanical',
    x: 23,
    y: 17,
    patrolRadius: 52,
    maxHp: 9,
    speed: 56,
    aggroRadius: 120,
    contactDamage: 1,
    shellReward: 4,
    armored: true,
  },
  {
    id: 'wraith_observatory',
    kind: 'wraith',
    name: 'Void Star-Wraith',
    islandId: 'observatory',
    x: 89,
    y: 18,
    patrolRadius: 52,
    maxHp: 7,
    speed: 68,
    aggroRadius: 128,
    contactDamage: 1,
    shellReward: 4,
  },
  {
    id: 'crab_tideforge',
    kind: 'husk_crab',
    name: 'Slag-Shell Crab',
    islandId: 'tideforge',
    x: 33,
    y: 65,
    patrolRadius: 52,
    maxHp: 10,
    speed: 58,
    aggroRadius: 122,
    contactDamage: 1,
    shellReward: 4,
    armored: true,
  },
  {
    id: 'wraith_anglers',
    kind: 'wraith',
    name: 'Fog Drifter',
    islandId: 'anglers',
    x: 54,
    y: 64,
    patrolRadius: 44,
    maxHp: 6,
    speed: 60,
    aggroRadius: 112,
    contactDamage: 1,
    shellReward: 3,
  },
  {
    id: 'crab_coral',
    kind: 'husk_crab',
    name: 'Reef-Armor Crab',
    islandId: 'coral',
    x: 94,
    y: 61,
    patrolRadius: 52,
    maxHp: 10,
    speed: 58,
    aggroRadius: 125,
    contactDamage: 1,
    shellReward: 4,
    armored: true,
  },
  // Stormwatch Reef Boss & Guard
  {
    id: 'wraith_stormwatch',
    kind: 'wraith',
    name: 'Tempest Stalker',
    islandId: 'stormwatch',
    x: 71,
    y: 67,
    patrolRadius: 44,
    maxHp: 7,
    speed: 66,
    aggroRadius: 120,
    contactDamage: 1,
    shellReward: 4,
  },
  {
    id: 'boss_dread_corsair',
    kind: 'dread_corsair',
    name: 'Dread Corsair',
    islandId: 'stormwatch',
    x: 73,
    y: 64,
    patrolRadius: 54,
    maxHp: 18,
    speed: 72,
    aggroRadius: 145,
    contactDamage: 2,
    shellReward: 10,
    armored: true,
    isBoss: true,
  },
  // Far Isolated #11: Sunken Driftwood Atoll Guardian
  {
    id: 'wraith_driftwood',
    kind: 'wraith',
    name: 'Abyssal Shipwreck Wraith',
    islandId: 'driftwood_shoal',
    x: 8,
    y: 67,
    patrolRadius: 46,
    maxHp: 9,
    speed: 68,
    aggroRadius: 130,
    contactDamage: 1,
    shellReward: 6,
  },
  // Far Isolated #12: Solstice Spire Guardians (guarding upper northern ridge above landing zone)
  {
    id: 'crab_solstice',
    kind: 'husk_crab',
    name: 'Obsidian Husk-Crab',
    islandId: 'solstice_spire',
    x: 111,
    y: 10,
    patrolRadius: 36,
    maxHp: 12,
    speed: 60,
    aggroRadius: 105,
    contactDamage: 1,
    shellReward: 7,
    armored: true,
  },
  {
    id: 'wraith_solstice',
    kind: 'wraith',
    name: 'Solstice Sentinel',
    islandId: 'solstice_spire',
    x: 109,
    y: 10,
    patrolRadius: 34,
    maxHp: 9,
    speed: 70,
    aggroRadius: 105,
    contactDamage: 1,
    shellReward: 6,
  },
];

export const WORLD_PROPS: WorldProp[] = [
  // Great Lighthouse on Central Sundial Isle
  { kind: 'lighthouse_tower', x: 58.5, y: 34.5, islandId: 'central' },
  // Central Plaza Sundial Fountain
  { kind: 'fountain', x: 58.5, y: 41.5, islandId: 'central' },
  // Central Signpost
  {
    kind: 'signpost',
    x: 56,
    y: 43,
    islandId: 'central',
    label: 'Bridges: N/W/E · South Pier: Animated Ferry · SE Helipad: Fast Sky-Chopper to all 12 Islands!',
  },
  // Parked Sky-Chopper on Central Helipad
  { kind: 'helicopter', x: 64.5, y: 46.5, islandId: 'central' },
  // Ferry Posts at every island dock
  ...ISLANDS.map((isl) => ({
    kind: 'ferry_post' as const,
    x: isl.dockTile.x,
    y: isl.dockTile.y,
    islandId: isl.id,
  })),
  // 16 Harbor Lanterns
  { kind: 'lantern', x: 54, y: 39 },
  { kind: 'lantern', x: 63, y: 39 },
  { kind: 'lantern', x: 54, y: 45 },
  { kind: 'lantern', x: 63, y: 45 },
  { kind: 'lantern', x: 57, y: 33 },
  { kind: 'lantern', x: 60, y: 33 },
  { kind: 'lantern', x: 49, y: 40 },
  { kind: 'lantern', x: 68, y: 40 },
  { kind: 'lantern', x: 57, y: 21 },
  { kind: 'lantern', x: 35, y: 39 },
  { kind: 'lantern', x: 81, y: 39 },
  { kind: 'lantern', x: 30, y: 20 },
  { kind: 'lantern', x: 84, y: 19 },
  { kind: 'lantern', x: 50, y: 64 },
  { kind: 'lantern', x: 9, y: 69 },
  { kind: 'lantern', x: 110, y: 16 },
  // District signature props
  { kind: 'sundial', x: 28, y: 40, islandId: 'clockwork' },
  { kind: 'oven', x: 88, y: 39, islandId: 'hearthstone' },
  { kind: 'telescope', x: 89, y: 15, islandId: 'observatory' },
  { kind: 'greenhouse_planter', x: 25, y: 16, islandId: 'botanical' },
  { kind: 'greenhouse_planter', x: 30, y: 16, islandId: 'botanical' },
  { kind: 'anvil', x: 27, y: 63, islandId: 'tideforge' },
  { kind: 'chart_table', x: 92, y: 60, islandId: 'coral' },
  { kind: 'harp_stand', x: 60, y: 18, islandId: 'pavilion' },
  // Far Isolated landmarks: Sunken Shipwreck & Ancient Spire Rocks
  { kind: 'shipwreck', x: 6.5, y: 64.5, islandId: 'driftwood_shoal' },
  { kind: 'crate', x: 10, y: 69, islandId: 'driftwood_shoal' },
  { kind: 'sundial', x: 110, y: 10.5, islandId: 'solstice_spire' },
  // Decorative sea-rocks in deep water
  { kind: 'sea_rock', x: 43, y: 16 },
  { kind: 'sea_rock', x: 71, y: 24 },
  { kind: 'sea_rock', x: 14, y: 36 },
  { kind: 'sea_rock', x: 102, y: 41 },
  { kind: 'sea_rock', x: 41, y: 76 },
  { kind: 'sea_rock', x: 96, y: 75 },
  // Moored boats bobbing near major piers
  { kind: 'boat', x: 58, y: 54 },
  { kind: 'boat', x: 33, y: 25 },
  { kind: 'boat', x: 80, y: 25 },
  { kind: 'boat', x: 50, y: 59 },
  { kind: 'boat', x: 66, y: 58 },
  { kind: 'boat', x: 84, y: 55 },
  { kind: 'boat', x: 14, y: 65 },
  { kind: 'boat', x: 104, y: 18 },
  // Lush coastal pines framing islands
  { kind: 'pine', x: 51, y: 36 },
  { kind: 'pine', x: 65, y: 36 },
  { kind: 'pine', x: 51, y: 47 },
  { kind: 'pine', x: 54, y: 16 },
  { kind: 'pine', x: 62, y: 15 },
  { kind: 'pine', x: 23, y: 14 },
  { kind: 'pine', x: 33, y: 14 },
  { kind: 'pine', x: 82, y: 15 },
  { kind: 'pine', x: 25, y: 35 },
  { kind: 'pine', x: 91, y: 36 },
  { kind: 'pine', x: 24, y: 59 },
  { kind: 'pine', x: 46, y: 63 },
  { kind: 'pine', x: 88, y: 57 },
  { kind: 'pine', x: 96, y: 59 },
  { kind: 'pine', x: 8, y: 61 },
];
