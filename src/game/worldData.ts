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

// Expanded 156x120 archipelago (3744x2880 px at 24x24 tiles) with 16 organic irregular islands,
// 6 far-isolated deep-sea reaches, and the 65-tile Great Southern Causeway bridge!
export const TILE_SIZE = 24;
export const MAP_WIDTH = 156;
export const MAP_HEIGHT = 120;

export const TOTAL_SHARDS = 8;
export const TOTAL_ISLANDS = 16;
export const TOTAL_SIDE_QUESTS = 20;
export const HELICOPTER_CHARTER_COST = 12;

export const FAR_ISOLATED_ISLAND_IDS: IslandId[] = [
  'driftwood_shoal',
  'solstice_spire',
  'mirage_keys',
  'abyssal_arch',
  'cinder_atoll',
  'eclipse_citadel',
];

export const LORE_NPC_IDS: NpcId[] = ['pippin', 'marta', 'gulliver', 'cora', 'bram', 'zelda'];

// Midpoint zone of the 65-tile Great Southern Causeway connecting Lantern's Edge <-> Horizon End
export const LONG_BRIDGE_MIDPOINT = { x1: 96, x2: 105, y1: 107, y2: 111 };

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
  'iron_armored_bane',
  'corsair_hunt',
  'grandmaster_trial',
  'master_artisan',
  'ace_record_breaker',
  'archipelago_chart',
  'far_reaches_scout',
  'long_bridge_walk',
  'sea_voyager',
  'sky_ace',
  'armory_collector',
  'sanctuary_outfitter',
  'shell_forager',
  'harbor_socialite',
  'folklore_listener',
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

// 20 Diverse, Non-Repetitive Quests spanning Delivery, Relics, Combat, Heavy Armor, Bosses,
// Mini-Game Mastery, High Scores, Cartography, Far Reaches, Long Bridge Pilgrimage, Ferry Sailing,
// Helicopter Aviation, Armory Forging, Gear Outfitting, Beachcombing, Community & Folklore!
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
    summary: 'Arm yourself with any weapon and slay 3 hostile Eclipse creatures patrolling the islands.',
    targetCount: 3,
    rewardShells: 10,
    rewardNote: '+10 Tide Shells',
  },
  iron_armored_bane: {
    id: 'iron_armored_bane',
    title: 'Shell-Cracker’s Oath',
    category: 'Heavy Combat',
    giverId: 'kael',
    summary: 'Break through heavy carapaces and defeat 3 armored foes (Husk-Crabs or the Dread Corsair).',
    targetCount: 3,
    rewardShells: 12,
    rewardNote: '+12 Tide Shells',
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
  master_artisan: {
    id: 'master_artisan',
    title: 'Eightfold Guild Master',
    category: 'Craftsmanship',
    giverId: 'mira',
    summary: 'Prove your versatility by winning all 8 distinct islander craft mini-games at least once.',
    targetCount: 8,
    rewardShells: 12,
    rewardNote: '+12 Tide Shells',
  },
  ace_record_breaker: {
    id: 'ace_record_breaker',
    title: 'Harbor Festival Record',
    category: 'High Score',
    giverId: 'taro',
    summary: 'Build a combined personal-best mini-game score of at least 2,500 points across all crafts.',
    targetCount: 2500,
    rewardShells: 12,
    rewardNote: '+12 Tide Shells',
  },
  archipelago_chart: {
    id: 'archipelago_chart',
    title: 'Grand Archipelago Atlas',
    category: 'Voyage',
    giverId: 'veyra',
    summary: 'Set foot on all 16 islands across Sundial Archipelago, including every far isolated reach.',
    targetCount: 16,
    rewardShells: 18,
    rewardNote: '+18 Tide Shells',
  },
  far_reaches_scout: {
    id: 'far_reaches_scout',
    title: 'Deep-Sea Horizon Scout',
    category: 'Expedition',
    giverId: 'nyx',
    summary: 'Chart all 6 Far Isolated Deep-Sea Reaches: Driftwood Atoll, Solstice Spire, Mirage Shoals, Abyssal Bastion, Lantern’s Edge, and Horizon End.',
    targetCount: 6,
    rewardShells: 16,
    rewardNote: '+16 Tide Shells',
  },
  long_bridge_walk: {
    id: 'long_bridge_walk',
    title: 'Pilgrim of the Endless Span',
    category: 'Pilgrimage',
    giverId: 'veyra',
    summary: 'Reach the far south outer isles and hike out to the midpoint lookout of the 65-tile Great Southern Causeway linking Lantern’s Edge and Horizon End.',
    targetCount: 1,
    rewardShells: 12,
    rewardNote: '+12 Tide Shells',
  },
  sea_voyager: {
    id: 'sea_voyager',
    title: 'Salt-Spray Commuter',
    category: 'Sailing',
    giverId: 'barnaby',
    summary: 'Complete 3 real-time Harbor Ferry Boat crossings across the archipelago’s sea lanes.',
    targetCount: 3,
    rewardShells: 8,
    rewardNote: '+8 Tide Shells',
  },
  sky_ace: {
    id: 'sky_ace',
    title: 'Cloud-Chopper Aviator',
    category: 'Aviation',
    giverId: 'vane',
    summary: 'Charter and complete 2 high-speed Sky-Chopper flights between island helipads.',
    targetCount: 2,
    rewardShells: 14,
    rewardNote: '+14 Tide Shells',
  },
  armory_collector: {
    id: 'armory_collector',
    title: 'Keeper’s Arsenal',
    category: 'Armory',
    giverId: 'kael',
    summary: 'Forge, buy, or earn at least 4 distinct weapons in your Keeper’s Armory.',
    targetCount: 4,
    rewardShells: 10,
    rewardNote: '+10 Tide Shells',
  },
  sanctuary_outfitter: {
    id: 'sanctuary_outfitter',
    title: 'Fully Outfitted Keeper',
    category: 'Outfitting',
    giverId: 'orin',
    summary: 'Acquire both Keeper Upgrades from Elder Orin’s shop: Swift Harbor Sandals & Golden Lantern Charm.',
    targetCount: 2,
    rewardShells: 10,
    rewardNote: '+10 Tide Shells',
  },
  shell_forager: {
    id: 'shell_forager',
    title: 'Low-Tide Beachcomber',
    category: 'Beachcombing',
    giverId: 'flora',
    summary: 'Pick up 18 wild Tide Shells glistening along the sands of the 16 islands.',
    targetCount: 18,
    rewardShells: 8,
    rewardNote: '+8 Tide Shells',
  },
  harbor_socialite: {
    id: 'harbor_socialite',
    title: 'Friend of Every Cove',
    category: 'Community',
    giverId: 'taro',
    summary: 'Introduce yourself and chat with at least 12 different islanders and townsfolk across the sea.',
    targetCount: 12,
    rewardShells: 8,
    rewardNote: '+8 Tide Shells',
  },
  folklore_listener: {
    id: 'folklore_listener',
    title: 'Collector of Tall Tales',
    category: 'Folklore',
    giverId: 'soren',
    summary: 'Pause to greet and listen to 4 of the archipelago’s pure-lore storytellers (Barnacle Pete, Auntie Marta, Gull-Watcher Milo, Pebble-Skipper Cora, Bridge-Poet Bram, or Hermit Mossback).',
    targetCount: 4,
    rewardShells: 9,
    rewardNote: '+9 Tide Shells',
  },
};

// 1 Central Island + 3 Bridged Isles + 6 Outer Isles + 6 Far Isolated Deep-Sea Reaches = 16 Irregular Islands!
// Sundial Isle ('central') is strictly index 0 so it always appears first.
export const ISLANDS: IslandDefinition[] = [
  {
    id: 'central',
    name: 'Sundial Isle',
    subtitle: 'Central Sanctuary & Great Lighthouse',
    isCentral: true,
    bounds: { x1: 65, y1: 41, x2: 87, y2: 63 },
    dockTile: { x: 76, y: 62 },
    waterBerthTile: { x: 76, y: 65 },
    arrivalTile: { x: 76, y: 60 },
    helipadTile: { x: 82, y: 56 },
    hasBridge: true,
    boatCost: 1,
    heliCost: HELICOPTER_CHARTER_COST,
    danger: 'Safe',
    npcId: 'orin',
  },
  // 3 CLOSE BRIDGED ISLANDS
  {
    id: 'pavilion',
    name: 'Pavilion Islet',
    subtitle: 'North Bridge · Wind-Chime Crescent',
    isCentral: false,
    bounds: { x1: 68, y1: 24, x2: 84, y2: 35 },
    dockTile: { x: 71, y: 34 },
    waterBerthTile: { x: 70, y: 37 },
    arrivalTile: { x: 71, y: 32 },
    helipadTile: { x: 80, y: 29 },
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
    bounds: { x1: 41, y1: 42, x2: 57, y2: 57 },
    dockTile: { x: 55, y: 55 },
    waterBerthTile: { x: 58, y: 57 },
    arrivalTile: { x: 53, y: 55 },
    helipadTile: { x: 44, y: 53 },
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
    bounds: { x1: 95, y1: 44, x2: 112, y2: 57 },
    dockTile: { x: 97, y: 55 },
    waterBerthTile: { x: 94, y: 58 },
    arrivalTile: { x: 99, y: 55 },
    helipadTile: { x: 107, y: 52 },
    hasBridge: true,
    boatCost: 1,
    heliCost: HELICOPTER_CHARTER_COST,
    danger: 'Low',
    npcId: 'taro',
    shardId: 'hearth',
  },
  // 6 OUTER ISLANDS
  {
    id: 'botanical',
    name: 'Botanical Isle',
    subtitle: 'NW Clover Grove · Glasshouse Gardens',
    isCentral: false,
    bounds: { x1: 36, y1: 20, x2: 54, y2: 35 },
    dockTile: { x: 50, y: 33 },
    waterBerthTile: { x: 52, y: 36 },
    arrivalTile: { x: 50, y: 31 },
    helipadTile: { x: 40, y: 30 },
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
    bounds: { x1: 95, y1: 22, x2: 113, y2: 35 },
    dockTile: { x: 99, y: 33 },
    waterBerthTile: { x: 97, y: 36 },
    arrivalTile: { x: 99, y: 31 },
    helipadTile: { x: 108, y: 30 },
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
    bounds: { x1: 40, y1: 66, x2: 56, y2: 81 },
    dockTile: { x: 52, y: 68 },
    waterBerthTile: { x: 55, y: 65 },
    arrivalTile: { x: 52, y: 70 },
    helipadTile: { x: 43, y: 76 },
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
    bounds: { x1: 62, y1: 70, x2: 76, y2: 83 },
    dockTile: { x: 68, y: 71 },
    waterBerthTile: { x: 68, y: 68 },
    arrivalTile: { x: 68, y: 73 },
    helipadTile: { x: 72, y: 76 },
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
    bounds: { x1: 81, y1: 69, x2: 97, y2: 82 },
    dockTile: { x: 85, y: 70 },
    waterBerthTile: { x: 84, y: 67 },
    arrivalTile: { x: 85, y: 72 },
    helipadTile: { x: 92, y: 78 },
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
    bounds: { x1: 102, y1: 65, x2: 117, y2: 79 },
    dockTile: { x: 104, y: 67 },
    waterBerthTile: { x: 101, y: 65 },
    arrivalTile: { x: 104, y: 69 },
    helipadTile: { x: 112, y: 74 },
    hasBridge: false,
    boatCost: 2,
    heliCost: HELICOPTER_CHARTER_COST,
    danger: 'High',
    npcId: 'veyra',
    shardId: 'reef',
  },
  // 6 FAR ISOLATED DEEP-SEA REACHES (Including 4 brand-new distant islands & the 65-tile Southern Causeway!)
  {
    id: 'driftwood_shoal',
    name: 'Sunken Driftwood Atoll',
    subtitle: 'Far West Isolated Sandbar · Shipwreck Cache',
    isCentral: false,
    isFarIsolated: true,
    bounds: { x1: 21, y1: 69, x2: 32, y2: 88 },
    dockTile: { x: 30, y: 75 },
    waterBerthTile: { x: 33, y: 75 },
    arrivalTile: { x: 28, y: 75 },
    helipadTile: { x: 25, y: 82 },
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
    bounds: { x1: 122, y1: 15, x2: 134, y2: 32 },
    dockTile: { x: 124, y: 27 },
    waterBerthTile: { x: 121, y: 28 },
    arrivalTile: { x: 126, y: 27 },
    helipadTile: { x: 129, y: 27 },
    hasBridge: false,
    boatCost: 5,
    heliCost: HELICOPTER_CHARTER_COST,
    danger: 'Extreme',
  },
  {
    id: 'mirage_keys',
    name: 'Mirage Shoals',
    subtitle: 'Very Far NW Isolated Atoll · Hermit’s Palm Keys',
    isCentral: false,
    isFarIsolated: true,
    bounds: { x1: 5, y1: 5, x2: 20, y2: 20 },
    dockTile: { x: 17, y: 17 },
    waterBerthTile: { x: 20, y: 19 },
    arrivalTile: { x: 15, y: 17 },
    helipadTile: { x: 8, y: 12 },
    hasBridge: false,
    boatCost: 5,
    heliCost: HELICOPTER_CHARTER_COST,
    danger: 'High',
    npcId: 'zelda',
  },
  {
    id: 'abyssal_arch',
    name: 'Abyssal Bastion',
    subtitle: 'Very Far SW Isolated Sea-Arch · Basalt Ruins',
    isCentral: false,
    isFarIsolated: true,
    bounds: { x1: 4, y1: 101, x2: 17, y2: 115 },
    dockTile: { x: 13, y: 103 },
    waterBerthTile: { x: 14, y: 100 },
    arrivalTile: { x: 13, y: 105 },
    helipadTile: { x: 7, y: 110 },
    hasBridge: false,
    boatCost: 5,
    heliCost: HELICOPTER_CHARTER_COST,
    danger: 'Extreme',
  },
  {
    id: 'cinder_atoll',
    name: 'Lantern’s Edge',
    subtitle: 'Very Far South-West Outer Isle · West Causeway Gate',
    isCentral: false,
    isFarIsolated: true,
    linkedBridgeNote: '65-Tile Causeway → Horizon End',
    bounds: { x1: 52, y1: 103, x2: 68, y2: 116 },
    dockTile: { x: 59, y: 104 },
    waterBerthTile: { x: 59, y: 101 },
    arrivalTile: { x: 59, y: 106 },
    helipadTile: { x: 55, y: 111 },
    hasBridge: false,
    boatCost: 5,
    heliCost: HELICOPTER_CHARTER_COST,
    danger: 'High',
  },
  {
    id: 'eclipse_citadel',
    name: 'Horizon End',
    subtitle: 'Very Far SE Outer Isle · East Causeway Gate',
    isCentral: false,
    isFarIsolated: true,
    linkedBridgeNote: '65-Tile Causeway → Lantern’s Edge',
    bounds: { x1: 132, y1: 102, x2: 149, y2: 116 },
    dockTile: { x: 138, y: 103 },
    waterBerthTile: { x: 138, y: 100 },
    arrivalTile: { x: 138, y: 105 },
    helipadTile: { x: 144, y: 111 },
    hasBridge: false,
    boatCost: 5,
    heliCost: HELICOPTER_CHARTER_COST,
    danger: 'Extreme',
  },
];

export const ISLAND_BY_ID: Record<IslandId, IslandDefinition> = Object.fromEntries(
  ISLANDS.map((isl) => [isl.id, isl])
) as Record<IslandId, IslandDefinition>;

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
      { cx: 76, cy: 52, rx: 10.5, ry: 9.8, warpAmp: 0.08, warpFreq: 5, phase: 0.4 },
      { cx: 76.5, cy: 45, rx: 6.2, ry: 4.5 },
      { cx: 83, cy: 56.5, rx: 4.6, ry: 4.2 },
      { cx: 68, cy: 53, rx: 3.8, ry: 4.5 },
      { cx: 76, cy: 60.5, rx: 4.2, ry: 3.0 },
      { cx: 68, cy: 60, rx: 3.4, ry: 3.2, subtract: true },
      { cx: 84.5, cy: 44.5, rx: 3.0, ry: 2.8, subtract: true },
    ],
  },
  pavilion: {
    interior: 'grass',
    blobs: [
      { cx: 76, cy: 29, rx: 8.2, ry: 4.6, warpAmp: 0.1, warpFreq: 4, phase: 1.1 },
      { cx: 70.5, cy: 32.5, rx: 3.5, ry: 2.8 },
      { cx: 81.5, cy: 30.5, rx: 3.4, ry: 3.2 },
      { cx: 76, cy: 34.2, rx: 2.8, ry: 1.8, subtract: true },
    ],
  },
  clockwork: {
    interior: 'grass',
    blobs: [
      { cx: 49, cy: 48.5, rx: 7.5, ry: 5.5, warpAmp: 0.09, warpFreq: 3, phase: 0.7 },
      { cx: 45, cy: 53.5, rx: 4.5, ry: 4.2 },
      { cx: 54, cy: 53, rx: 3.6, ry: 4.2 },
      { cx: 41.5, cy: 43.5, rx: 3.0, ry: 2.6, subtract: true },
      { cx: 50.5, cy: 56.5, rx: 2.6, ry: 2.0, subtract: true },
    ],
  },
  hearthstone: {
    interior: 'grass',
    blobs: [
      { cx: 103, cy: 50, rx: 8.0, ry: 5.2, warpAmp: 0.1, warpFreq: 4, phase: 2.2 },
      { cx: 108, cy: 53.5, rx: 4.4, ry: 4.0 },
      { cx: 98.5, cy: 53.5, rx: 3.6, ry: 3.4 },
      { cx: 106, cy: 44.2, rx: 3.4, ry: 2.2, subtract: true },
    ],
  },
  botanical: {
    interior: 'grass',
    blobs: [
      { cx: 45, cy: 26.5, rx: 6.4, ry: 5.2 },
      { cx: 40.5, cy: 29.5, rx: 4.8, ry: 4.4 },
      { cx: 50, cy: 30.5, rx: 4.5, ry: 4.2 },
      { cx: 47, cy: 23.5, rx: 5.2, ry: 3.4 },
      { cx: 39, cy: 22.2, rx: 3.0, ry: 2.6, subtract: true },
      { cx: 45.5, cy: 34.0, rx: 3.2, ry: 2.2, subtract: true },
    ],
  },
  observatory: {
    interior: 'grass',
    blobs: [
      { cx: 104, cy: 28, rx: 7.4, ry: 5.2, warpAmp: 0.12, warpFreq: 5, phase: 1.7 },
      { cx: 109, cy: 29.5, rx: 4.4, ry: 4.2 },
      { cx: 99.5, cy: 31, rx: 4.2, ry: 3.8 },
      { cx: 110, cy: 24, rx: 3.8, ry: 2.8 },
      { cx: 98, cy: 23.5, rx: 3.4, ry: 2.8, subtract: true },
    ],
  },
  tideforge: {
    interior: 'grass',
    blobs: [
      { cx: 48, cy: 73.5, rx: 7.2, ry: 5.6, warpAmp: 0.09, warpFreq: 4, phase: 0.3 },
      { cx: 43.5, cy: 76.5, rx: 4.2, ry: 3.8 },
      { cx: 52.5, cy: 70.5, rx: 3.8, ry: 3.6 },
      { cx: 42.5, cy: 69.5, rx: 3.5, ry: 3.0 },
      { cx: 54, cy: 78.5, rx: 3.2, ry: 2.6, subtract: true },
    ],
  },
  anglers: {
    interior: 'grass',
    blobs: [
      { cx: 69, cy: 75, rx: 6.8, ry: 5.0, warpAmp: 0.08, warpFreq: 4, phase: 2.5 },
      { cx: 72.5, cy: 77.5, rx: 4.0, ry: 3.8 },
      { cx: 65, cy: 77, rx: 3.6, ry: 4.0 },
      { cx: 64, cy: 81.5, rx: 2.6, ry: 2.2, subtract: true },
    ],
  },
  stormwatch: {
    interior: 'cobble',
    blobs: [
      { cx: 89, cy: 75, rx: 7.6, ry: 5.4, warpAmp: 0.11, warpFreq: 6, phase: 0.9 },
      { cx: 93, cy: 78.5, rx: 4.2, ry: 3.6 },
      { cx: 85, cy: 72.5, rx: 3.8, ry: 3.6 },
      { cx: 94.5, cy: 70.5, rx: 3.2, ry: 2.6, subtract: true },
    ],
  },
  coral: {
    interior: 'sand',
    blobs: [
      { cx: 109.5, cy: 72, rx: 7.4, ry: 5.6, warpAmp: 0.1, warpFreq: 5, phase: 1.5 },
      { cx: 113, cy: 75, rx: 4.2, ry: 3.8 },
      { cx: 105, cy: 69, rx: 3.8, ry: 3.5 },
      { cx: 114, cy: 66.5, rx: 3.0, ry: 2.5, subtract: true },
      { cx: 104, cy: 77.5, rx: 3.0, ry: 2.6, subtract: true },
    ],
  },
  driftwood_shoal: {
    interior: 'sand',
    blobs: [
      { cx: 27.5, cy: 75, rx: 4.5, ry: 5.0, warpAmp: 0.1, warpFreq: 4, phase: 0.6 },
      { cx: 25.5, cy: 82.5, rx: 4.4, ry: 4.6, warpAmp: 0.08, warpFreq: 3, phase: 1.8 },
      { cx: 26.5, cy: 78.8, rx: 3.6, ry: 3.8 },
      { cx: 22.2, cy: 72, rx: 2.5, ry: 2.8, subtract: true },
      { cx: 31.0, cy: 84.5, rx: 2.6, ry: 2.6, subtract: true },
    ],
  },
  solstice_spire: {
    interior: 'cobble',
    blobs: [
      { cx: 128, cy: 23.5, rx: 5.6, ry: 6.4, warpAmp: 0.13, warpFreq: 5, phase: 2.1 },
      { cx: 129.5, cy: 28, rx: 4.4, ry: 3.6 },
      { cx: 125.5, cy: 26.5, rx: 3.6, ry: 3.0 },
      { cx: 132.5, cy: 18.5, rx: 2.6, ry: 2.4, subtract: true },
      { cx: 123.0, cy: 18.5, rx: 2.4, ry: 2.5, subtract: true },
    ],
  },
  // 4 BRAND-NEW VERY FAR AWAY OUTER ISLANDS
  mirage_keys: {
    interior: 'sand',
    blobs: [
      { cx: 12, cy: 12, rx: 6.4, ry: 5.8, warpAmp: 0.11, warpFreq: 5, phase: 0.8 },
      { cx: 16, cy: 16.5, rx: 3.6, ry: 3.2 }, // SE pier spit
      { cx: 9, cy: 13, rx: 3.8, ry: 3.5 }, // West helipad terrace
      { cx: 17.5, cy: 7.5, rx: 3.0, ry: 2.6, subtract: true },
      { cx: 6.5, cy: 18.0, rx: 2.8, ry: 2.4, subtract: true },
    ],
  },
  abyssal_arch: {
    interior: 'cobble',
    blobs: [
      { cx: 10.5, cy: 108.5, rx: 5.8, ry: 5.4, warpAmp: 0.12, warpFreq: 5, phase: 1.9 },
      { cx: 13.5, cy: 105, rx: 3.2, ry: 2.8 },
      { cx: 7.8, cy: 111, rx: 3.8, ry: 3.4 },
      { cx: 5.2, cy: 103.2, rx: 2.6, ry: 2.4, subtract: true },
      { cx: 16.2, cy: 113.5, rx: 2.5, ry: 2.4, subtract: true },
    ],
  },
  cinder_atoll: {
    interior: 'grass',
    blobs: [
      { cx: 60, cy: 109.5, rx: 6.8, ry: 4.8, warpAmp: 0.09, warpFreq: 4, phase: 1.3 },
      { cx: 59, cy: 105.5, rx: 3.4, ry: 2.4 },
      { cx: 55.5, cy: 111.5, rx: 3.8, ry: 3.0 },
      { cx: 66.2, cy: 109.5, rx: 3.2, ry: 2.8 },
      { cx: 65.8, cy: 104.2, rx: 2.6, ry: 2.2, subtract: true },
    ],
  },
  eclipse_citadel: {
    interior: 'cobble',
    blobs: [
      { cx: 140.5, cy: 109.5, rx: 7.4, ry: 5.6, warpAmp: 0.11, warpFreq: 6, phase: 2.6 },
      { cx: 138, cy: 104.8, rx: 3.4, ry: 2.5 },
      { cx: 144.8, cy: 111.5, rx: 4.0, ry: 3.4 },
      { cx: 133.5, cy: 109.5, rx: 3.4, ry: 2.8 },
      { cx: 146.8, cy: 103.2, rx: 2.8, ry: 2.4, subtract: true },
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

  // 1. Sculpt each of the 16 organic irregular islands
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

      const isEdge =
        !landMask[y - 1][x] ||
        !landMask[y + 1][x] ||
        !landMask[y][x - 1] ||
        !landMask[y][x + 1];
      const interior = ISLAND_SHAPES[owner].interior;
      grid[y][x] = isEdge ? 'sand' : interior;
    }
  }

  // 3. Decorative uninhabited sea-stacks & tiny reef skerries in open ocean
  const seaStacks = [
    { x: 61, y: 26 },
    { x: 89, y: 34 },
    { x: 32, y: 46 },
    { x: 120, y: 51 },
    { x: 59, y: 86 },
    { x: 114, y: 85 },
    { x: 34, y: 59 },
    { x: 118, y: 37 },
    { x: 26, y: 29 },
    { x: 138, y: 56 },
    { x: 46, y: 95 },
    { x: 108, y: 12 },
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

  // 4. Central Sundial Isle Plaza & Lighthouse Sanctuary (shifted +18, +10)
  fillRect(71, 46, 81, 59, 'cobble', 'central');
  fillRect(74, 44, 79, 45, 'lighthouse_base', 'central');
  fillRect(73, 46, 80, 48, 'cobble', 'central');
  fillRect(71, 51, 72, 52, 'flowers', 'central');
  fillRect(80, 51, 81, 52, 'flowers', 'central');
  fillRect(71, 56, 72, 57, 'flowers', 'central');
  // Avenues to North, West, East bridges and South Ferry Pier
  fillRect(75, 42, 78, 44, 'cobble', 'central');
  fillRect(66, 51, 71, 52, 'cobble', 'central');
  fillRect(81, 51, 86, 52, 'cobble', 'central');
  fillRect(75, 59, 77, 61, 'cobble', 'central');

  // 5. Three Timber Bridges connecting Central Isle to the 3 close islands
  fillRect(76, 32, 77, 42, 'bridge'); // North Bridge -> Pavilion Islet
  fillRect(56, 51, 66, 52, 'bridge'); // West Bridge -> Clockwork Isle
  fillRect(86, 51, 96, 52, 'bridge'); // East Bridge -> Hearthstone Isle

  // 5b. THE GREAT SOUTHERN CAUSEWAY — Extremely Long 65-Tile Deep-Sea Bridge
  // connecting the two very far away southern outer islands: Lantern's Edge <-> Horizon End!
  fillRect(66, 109, 134, 110, 'bridge');
  // Scenic midpoint lookout balcony on north side for Bridge-Poet Bram (does not obstruct bridge traffic!)
  fillRect(99, 107, 101, 108, 'wood_pier', 'cinder_atoll');

  // 6. Landmark Architecture on every island
  // Pavilion Islet
  fillRect(73, 27, 79, 32, 'cobble', 'pavilion');
  fillRect(71, 28, 72, 29, 'flowers', 'pavilion');
  fillRect(80, 26, 81, 27, 'flowers', 'pavilion');

  // Clockwork Isle
  fillRect(45, 45, 49, 46, 'roof_brass', 'clockwork');
  fillRect(45, 47, 49, 47, 'wall', 'clockwork');
  fillRect(44, 48, 55, 52, 'cobble', 'clockwork');
  fillRect(51, 45, 53, 46, 'flowers', 'clockwork');

  // Hearthstone Isle
  fillRect(103, 46, 107, 47, 'roof_red', 'hearthstone');
  fillRect(103, 48, 107, 48, 'wall', 'hearthstone');
  fillRect(97, 49, 107, 53, 'cobble', 'hearthstone');
  fillRect(99, 47, 101, 48, 'flowers', 'hearthstone');

  // Botanical Isle
  fillRect(43, 23, 47, 24, 'roof_green', 'botanical');
  fillRect(43, 25, 47, 25, 'wall', 'botanical');
  fillRect(40, 27, 50, 30, 'flowers', 'botanical');
  fillRect(43, 26, 49, 31, 'cobble', 'botanical');

  // Observatory Crag
  fillRect(102, 24, 108, 24, 'cliff', 'observatory');
  fillRect(109, 24, 109, 28, 'cliff', 'observatory');
  fillRect(99, 26, 107, 31, 'cobble', 'observatory');
  fillRect(99, 25, 101, 26, 'flowers', 'observatory');

  // Tideforge Isle
  fillRect(43, 70, 47, 71, 'roof_blue', 'tideforge');
  fillRect(43, 72, 47, 72, 'wall', 'tideforge');
  fillRect(44, 73, 52, 77, 'cobble', 'tideforge');
  setTile(42, 75, 'tide_pool', 'tideforge');

  // Angler's Atoll
  fillRect(67, 73, 70, 81, 'wood_pier', 'anglers');
  fillRect(65, 73, 72, 76, 'cobble', 'anglers');
  setTile(64, 76, 'tide_pool', 'anglers');

  // Stormwatch Reef
  fillRect(84, 71, 93, 71, 'cliff', 'stormwatch');
  setTile(85, 71, 'cobble', 'stormwatch');
  setTile(86, 71, 'cobble', 'stormwatch');
  fillRect(84, 72, 93, 78, 'cobble', 'stormwatch');

  // Coral Cay
  fillRect(107, 69, 113, 74, 'grass', 'coral');
  fillRect(106, 70, 112, 73, 'cobble', 'coral');
  setTile(105, 73, 'tide_pool', 'coral');
  setTile(114, 71, 'tide_pool', 'coral');

  // Far Isolated #11: Sunken Driftwood Atoll
  fillRect(25, 74, 29, 82, 'sand', 'driftwood_shoal');
  fillRect(26, 76, 28, 80, 'grass', 'driftwood_shoal');
  setTile(25, 78, 'tide_pool', 'driftwood_shoal');
  setTile(27, 84, 'tide_pool', 'driftwood_shoal');

  // Far Isolated #12: Solstice Spire
  fillRect(126, 18, 130, 19, 'cliff', 'solstice_spire');
  fillRect(125, 21, 131, 28, 'cobble', 'solstice_spire');
  setTile(127, 20, 'flowers', 'solstice_spire');
  setTile(131, 24, 'tide_pool', 'solstice_spire');

  // Far Isolated #13: Mirage Shoals (Very Far NW)
  fillRect(9, 9, 14, 14, 'grass', 'mirage_keys');
  fillRect(10, 10, 13, 13, 'flowers', 'mirage_keys');
  setTile(15, 12, 'tide_pool', 'mirage_keys');
  setTile(10, 16, 'tide_pool', 'mirage_keys');

  // Far Isolated #14: Abyssal Bastion (Very Far SW)
  fillRect(8, 105, 13, 111, 'cobble', 'abyssal_arch');
  fillRect(9, 106, 11, 106, 'cliff', 'abyssal_arch');
  setTile(14, 109, 'tide_pool', 'abyssal_arch');

  // Far Isolated #15: Lantern's Edge (West Gate of the 65-Tile Great Southern Causeway)
  fillRect(57, 106, 66, 111, 'cobble', 'cinder_atoll');
  fillRect(57, 107, 58, 108, 'flowers', 'cinder_atoll');
  setTile(62, 112, 'tide_pool', 'cinder_atoll');

  // Far Isolated #16: Horizon End (East Gate of the 65-Tile Great Southern Causeway)
  fillRect(134, 106, 145, 112, 'cobble', 'eclipse_citadel');
  fillRect(139, 105, 142, 105, 'cliff', 'eclipse_citadel');
  setTile(141, 108, 'flowers', 'eclipse_citadel');
  setTile(136, 113, 'tide_pool', 'eclipse_citadel');

  // 7. Stamp Ferry Wood Piers, guaranteed walkable Dock<->Arrival connectors, Water Berths, and Helipads
  for (const isl of ISLANDS) {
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
export const PLAYER_SPAWN_TILE = { x: 76, y: 54 };

// Great Lighthouse Pedestal on Central Sundial Isle
export const LIGHTHOUSE_PEDESTAL = { x: 76.5, y: 47 };

// 10 Functional Keepers/Artisans + 6 Pure-Lore Townsfolk = 16 Islanders!
export const NPCS: NpcDefinition[] = [
  {
    id: 'orin',
    name: 'Elder Orin',
    role: 'Lighthouse Keeper & Armorer',
    islandId: 'central',
    x: 79,
    y: 48,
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
    x: 76,
    y: 29,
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
    x: 49,
    y: 50,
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
    x: 103,
    y: 50,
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
    x: 45,
    y: 27,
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
    x: 104,
    y: 28,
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
    x: 47,
    y: 73,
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
    x: 69,
    y: 78,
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
    x: 85,
    y: 74,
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
    x: 109,
    y: 71,
    facing: 'left',
    shardId: 'reef',
    miniGameId: 'reef',
    accentColor: '#4ea8de',
    voicePitch: 290,
    landmark: 'Coral Cay (SE Ferry)',
  },
  // 6 PURE-LORE TOWNSFOLK & WAYFARERS (Warm greetings & playful folklore only — zero practical value!)
  {
    id: 'pippin',
    name: 'Old Barnacle Pete',
    role: 'Retired Harbor Storyteller',
    islandId: 'central',
    x: 71,
    y: 54,
    facing: 'right',
    isLoreOnly: true,
    accentColor: '#9be7e5',
    voicePitch: 170,
    landmark: 'Sundial Isle West Promenade',
  },
  {
    id: 'marta',
    name: 'Auntie Marta',
    role: 'Teatime Neighbor',
    islandId: 'central',
    x: 81,
    y: 54,
    facing: 'left',
    isLoreOnly: true,
    accentColor: '#ffd6a5',
    voicePitch: 310,
    landmark: 'Sundial Isle East Terrace',
  },
  {
    id: 'gulliver',
    name: 'Gull-Watcher Milo',
    role: 'Amateur Seabird Critic',
    islandId: 'pavilion',
    x: 72,
    y: 29,
    facing: 'down',
    isLoreOnly: true,
    accentColor: '#fde08d',
    voicePitch: 280,
    landmark: 'Pavilion Islet Breeze Lawn',
  },
  {
    id: 'cora',
    name: 'Pebble-Skipper Cora',
    role: 'Shoreline Daydreamer',
    islandId: 'anglers',
    x: 66,
    y: 75,
    facing: 'right',
    isLoreOnly: true,
    accentColor: '#7be3b5',
    voicePitch: 340,
    landmark: 'Angler’s Atoll Tide Cove',
  },
  {
    id: 'bram',
    name: 'Bridge-Poet Bram',
    role: 'Causeway Haiku Wanderer',
    islandId: 'cinder_atoll',
    x: 100,
    y: 107,
    facing: 'down',
    isLoreOnly: true,
    accentColor: '#c7b8ff',
    voicePitch: 245,
    landmark: 'Great Southern Causeway Midpoint',
  },
  {
    id: 'zelda',
    name: 'Hermit Mossback',
    role: 'Driftwood Spoon Collector',
    islandId: 'mirage_keys',
    x: 11,
    y: 9,
    facing: 'down',
    isLoreOnly: true,
    accentColor: '#a6f2c0',
    voicePitch: 195,
    landmark: 'Mirage Shoals (Far NW Keys)',
  },
];

// 47 Tide Shells scattered across all 16 islands (plenty for travel, armory & the 18-shell Beachcomber quest!)
export const SHELL_SPAWNS: ShellSpawn[] = [
  // Safe Central Isle starter shells
  { id: 'shell_central_w', islandId: 'central', x: 69, y: 54 },
  { id: 'shell_central_e', islandId: 'central', x: 83, y: 53 },
  { id: 'shell_central_nw', islandId: 'central', x: 70, y: 47 },
  { id: 'shell_central_ne', islandId: 'central', x: 81, y: 47 },
  { id: 'shell_central_s', islandId: 'central', x: 73, y: 59 },
  // 3 Bridged islands
  { id: 'shell_pavilion_w', islandId: 'pavilion', x: 71, y: 29 },
  { id: 'shell_pavilion_e', islandId: 'pavilion', x: 81, y: 27 },
  { id: 'shell_clock_n', islandId: 'clockwork', x: 53, y: 46 },
  { id: 'shell_clock_w', islandId: 'clockwork', x: 43, y: 50 },
  { id: 'shell_hearth_n', islandId: 'hearthstone', x: 99, y: 48 },
  { id: 'shell_hearth_e', islandId: 'hearthstone', x: 109, y: 50 },
  // 6 Outer Boat/Heli islands
  { id: 'shell_botanical_n', islandId: 'botanical', x: 49, y: 25 },
  { id: 'shell_botanical_w', islandId: 'botanical', x: 40, y: 28 },
  { id: 'shell_obs_w', islandId: 'observatory', x: 99, y: 28 },
  { id: 'shell_obs_s', islandId: 'observatory', x: 105, y: 31 },
  { id: 'shell_forge_e', islandId: 'tideforge', x: 52, y: 73 },
  { id: 'shell_forge_s', islandId: 'tideforge', x: 47, y: 77 },
  { id: 'shell_anglers_w', islandId: 'anglers', x: 65, y: 74 },
  { id: 'shell_anglers_pier', islandId: 'anglers', x: 69, y: 80 },
  { id: 'shell_storm_e', islandId: 'stormwatch', x: 93, y: 74 },
  { id: 'shell_coral_n', islandId: 'coral', x: 112, y: 69 },
  { id: 'shell_coral_s', islandId: 'coral', x: 108, y: 75 },
  // Far Isolated #11: Sunken Driftwood Atoll
  { id: 'shell_drift_1', islandId: 'driftwood_shoal', x: 27, y: 72 },
  { id: 'shell_drift_2', islandId: 'driftwood_shoal', x: 29, y: 78 },
  { id: 'shell_drift_3', islandId: 'driftwood_shoal', x: 24, y: 80 },
  { id: 'shell_drift_4', islandId: 'driftwood_shoal', x: 27, y: 85 },
  // Far Isolated #12: Solstice Spire
  { id: 'shell_solstice_1', islandId: 'solstice_spire', x: 129, y: 21 },
  { id: 'shell_solstice_2', islandId: 'solstice_spire', x: 125, y: 23 },
  { id: 'shell_solstice_3', islandId: 'solstice_spire', x: 131, y: 26 },
  { id: 'shell_solstice_4', islandId: 'solstice_spire', x: 127, y: 25 },
  { id: 'shell_solstice_5', islandId: 'solstice_spire', x: 128, y: 29 },
  // Far Isolated #13: Mirage Shoals (4 shells)
  { id: 'shell_mirage_1', islandId: 'mirage_keys', x: 9, y: 10 },
  { id: 'shell_mirage_2', islandId: 'mirage_keys', x: 14, y: 11 },
  { id: 'shell_mirage_3', islandId: 'mirage_keys', x: 12, y: 15 },
  { id: 'shell_mirage_4', islandId: 'mirage_keys', x: 15, y: 15 },
  // Far Isolated #14: Abyssal Bastion (4 shells)
  { id: 'shell_abyssal_1', islandId: 'abyssal_arch', x: 10, y: 108 },
  { id: 'shell_abyssal_2', islandId: 'abyssal_arch', x: 13, y: 108 },
  { id: 'shell_abyssal_3', islandId: 'abyssal_arch', x: 9, y: 112 },
  { id: 'shell_abyssal_4', islandId: 'abyssal_arch', x: 11, y: 111 },
  // Far Isolated #15: Lantern's Edge (4 shells)
  { id: 'shell_cinder_1', islandId: 'cinder_atoll', x: 58, y: 108 },
  { id: 'shell_cinder_2', islandId: 'cinder_atoll', x: 62, y: 107 },
  { id: 'shell_cinder_3', islandId: 'cinder_atoll', x: 65, y: 110 },
  { id: 'shell_cinder_4', islandId: 'cinder_atoll', x: 60, y: 112 },
  // Far Isolated #16: Horizon End (4 shells)
  { id: 'shell_horizon_1', islandId: 'eclipse_citadel', x: 135, y: 109 },
  { id: 'shell_horizon_2', islandId: 'eclipse_citadel', x: 140, y: 107 },
  { id: 'shell_horizon_3', islandId: 'eclipse_citadel', x: 143, y: 109 },
  { id: 'shell_horizon_4', islandId: 'eclipse_citadel', x: 138, y: 112 },
];

// 10 Side Quest Relics across the archipelago
export const QUEST_ITEM_SPAWNS: QuestItemSpawn[] = [
  // Nyx's Lost Brass Lenses -> Sun-Beam Prism
  { id: 'lens_botanical', questId: 'lost_lenses', islandId: 'botanical', kind: 'lens', label: 'Brass Telescope Lens', x: 50, y: 28 },
  { id: 'lens_anglers', questId: 'lost_lenses', islandId: 'anglers', kind: 'lens', label: 'Brass Telescope Lens', x: 72, y: 74 },
  { id: 'lens_coral', questId: 'lost_lenses', islandId: 'coral', kind: 'lens', label: 'Brass Telescope Lens', x: 113, y: 72 },
  // Flora's Greenhouse Sea-Glass -> Briar-Glass Scythe
  { id: 'glass_botanical', questId: 'sea_glass', islandId: 'botanical', kind: 'seaglass', label: 'Emerald Sea-Glass', x: 39, y: 31 },
  { id: 'glass_obs', questId: 'sea_glass', islandId: 'observatory', kind: 'seaglass', label: 'Emerald Sea-Glass', x: 107, y: 26 },
  { id: 'glass_forge', questId: 'sea_glass', islandId: 'tideforge', kind: 'seaglass', label: 'Emerald Sea-Glass', x: 43, y: 74 },
  { id: 'glass_coral', questId: 'sea_glass', islandId: 'coral', kind: 'seaglass', label: 'Emerald Sea-Glass', x: 106, y: 73 },
  // Soren's Driftwood Tuning Keys -> Echo Bell-Hammer
  { id: 'key_clockwork', questId: 'driftwood_song', islandId: 'clockwork', kind: 'tuning_key', label: 'Driftwood Tuning Key', x: 48, y: 53 },
  { id: 'key_hearth', questId: 'driftwood_song', islandId: 'hearthstone', kind: 'tuning_key', label: 'Driftwood Tuning Key', x: 104, y: 54 },
  { id: 'key_anglers', questId: 'driftwood_song', islandId: 'anglers', kind: 'tuning_key', label: 'Driftwood Tuning Key', x: 65, y: 78 },
];

// Roaming Archipelago Enemies across bridged, outer, and all 6 far-isolated reaches!
export const ENEMY_SPAWNS: EnemySpawn[] = [
  // Bridged islands
  {
    id: 'wraith_pavilion',
    kind: 'wraith',
    name: 'Eclipse Wraith',
    islandId: 'pavilion',
    x: 80,
    y: 27,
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
    x: 44,
    y: 48,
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
    x: 108,
    y: 49,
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
    x: 41,
    y: 27,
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
    x: 107,
    y: 28,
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
    x: 51,
    y: 75,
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
    x: 72,
    y: 74,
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
    x: 112,
    y: 71,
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
    x: 89,
    y: 77,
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
    x: 91,
    y: 74,
    patrolRadius: 54,
    maxHp: 18,
    speed: 72,
    aggroRadius: 145,
    contactDamage: 2,
    shellReward: 10,
    armored: true,
    isBoss: true,
  },
  // Far Isolated #11: Sunken Driftwood Atoll
  {
    id: 'wraith_driftwood',
    kind: 'wraith',
    name: 'Abyssal Shipwreck Wraith',
    islandId: 'driftwood_shoal',
    x: 26,
    y: 77,
    patrolRadius: 46,
    maxHp: 9,
    speed: 68,
    aggroRadius: 130,
    contactDamage: 1,
    shellReward: 6,
  },
  // Far Isolated #12: Solstice Spire
  {
    id: 'crab_solstice',
    kind: 'husk_crab',
    name: 'Obsidian Husk-Crab',
    islandId: 'solstice_spire',
    x: 129,
    y: 20,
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
    x: 127,
    y: 20,
    patrolRadius: 34,
    maxHp: 9,
    speed: 70,
    aggroRadius: 105,
    contactDamage: 1,
    shellReward: 6,
  },
  // Far Isolated #13: Mirage Shoals (safely clear of dock & helipad!)
  {
    id: 'crab_mirage',
    kind: 'husk_crab',
    name: 'Mirage-Shell Crab',
    islandId: 'mirage_keys',
    x: 14,
    y: 9,
    patrolRadius: 36,
    maxHp: 11,
    speed: 58,
    aggroRadius: 100,
    contactDamage: 1,
    shellReward: 6,
    armored: true,
  },
  // Far Isolated #14: Abyssal Bastion
  {
    id: 'crab_abyssal',
    kind: 'husk_crab',
    name: 'Basalt Husk-Crab',
    islandId: 'abyssal_arch',
    x: 12,
    y: 111,
    patrolRadius: 36,
    maxHp: 12,
    speed: 58,
    aggroRadius: 96,
    contactDamage: 1,
    shellReward: 7,
    armored: true,
  },
  {
    id: 'wraith_abyssal',
    kind: 'wraith',
    name: 'Deep-Tide Phantom',
    islandId: 'abyssal_arch',
    x: 8,
    y: 106,
    patrolRadius: 34,
    maxHp: 9,
    speed: 66,
    aggroRadius: 92,
    contactDamage: 1,
    shellReward: 6,
  },
  // Far Isolated #15: Lantern's Edge
  {
    id: 'wraith_cinder',
    kind: 'wraith',
    name: 'Southern Lantern Wraith',
    islandId: 'cinder_atoll',
    x: 64,
    y: 111,
    patrolRadius: 36,
    maxHp: 9,
    speed: 64,
    aggroRadius: 96,
    contactDamage: 1,
    shellReward: 6,
  },
  // Far Isolated #16: Horizon End
  {
    id: 'crab_horizon',
    kind: 'husk_crab',
    name: 'Horizon-Plate Crab',
    islandId: 'eclipse_citadel',
    x: 144,
    y: 106,
    patrolRadius: 36,
    maxHp: 13,
    speed: 60,
    aggroRadius: 100,
    contactDamage: 1,
    shellReward: 8,
    armored: true,
  },
  {
    id: 'wraith_horizon',
    kind: 'wraith',
    name: 'Horizon Eclipse Shade',
    islandId: 'eclipse_citadel',
    x: 139,
    y: 112,
    patrolRadius: 38,
    maxHp: 10,
    speed: 68,
    aggroRadius: 98,
    contactDamage: 1,
    shellReward: 7,
  },
];

export const WORLD_PROPS: WorldProp[] = [
  // Great Lighthouse on Central Sundial Isle
  { kind: 'lighthouse_tower', x: 76.5, y: 44.5, islandId: 'central' },
  // Central Plaza Sundial Fountain
  { kind: 'fountain', x: 76.5, y: 51.5, islandId: 'central' },
  // Central Signpost
  {
    kind: 'signpost',
    x: 74,
    y: 53,
    islandId: 'central',
    label: 'Bridges: N/W/E · South Pier: Animated Ferry · SE Helipad: Fast Sky-Chopper to all 16 Islands!',
  },
  // Parked Sky-Chopper on Central Helipad
  { kind: 'helicopter', x: 82.5, y: 56.5, islandId: 'central' },
  // Ferry Posts at every island dock
  ...ISLANDS.map((isl) => ({
    kind: 'ferry_post' as const,
    x: isl.dockTile.x,
    y: isl.dockTile.y,
    islandId: isl.id,
  })),
  // Harbor Lanterns (including spaced beacon lanterns across the 65-tile Great Southern Causeway!)
  { kind: 'lantern', x: 72, y: 49 },
  { kind: 'lantern', x: 81, y: 49 },
  { kind: 'lantern', x: 72, y: 55 },
  { kind: 'lantern', x: 81, y: 55 },
  { kind: 'lantern', x: 75, y: 43 },
  { kind: 'lantern', x: 78, y: 43 },
  { kind: 'lantern', x: 67, y: 50 },
  { kind: 'lantern', x: 86, y: 50 },
  { kind: 'lantern', x: 75, y: 31 },
  { kind: 'lantern', x: 53, y: 49 },
  { kind: 'lantern', x: 99, y: 49 },
  { kind: 'lantern', x: 48, y: 30 },
  { kind: 'lantern', x: 102, y: 29 },
  { kind: 'lantern', x: 68, y: 74 },
  { kind: 'lantern', x: 27, y: 79 },
  { kind: 'lantern', x: 128, y: 26 },
  { kind: 'lantern', x: 12, y: 12 },
  { kind: 'lantern', x: 10, y: 109 },
  { kind: 'lantern', x: 61, y: 109 },
  { kind: 'lantern', x: 138, y: 110 },
  // Spaced Lanterns bolted cleanly along the north edge of the 65-Tile Great Southern Causeway!
  { kind: 'lantern', x: 72, y: 109 },
  { kind: 'lantern', x: 80, y: 109 },
  { kind: 'lantern', x: 88, y: 109 },
  { kind: 'lantern', x: 96, y: 109 },
  { kind: 'lantern', x: 99, y: 107 },
  { kind: 'lantern', x: 101, y: 107 },
  { kind: 'lantern', x: 104, y: 109 },
  { kind: 'lantern', x: 112, y: 109 },
  { kind: 'lantern', x: 120, y: 109 },
  { kind: 'lantern', x: 128, y: 109 },
  // District signature props
  { kind: 'sundial', x: 46, y: 50, islandId: 'clockwork' },
  { kind: 'oven', x: 106, y: 49, islandId: 'hearthstone' },
  { kind: 'telescope', x: 107, y: 25, islandId: 'observatory' },
  { kind: 'greenhouse_planter', x: 43, y: 26, islandId: 'botanical' },
  { kind: 'greenhouse_planter', x: 48, y: 26, islandId: 'botanical' },
  { kind: 'anvil', x: 45, y: 73, islandId: 'tideforge' },
  { kind: 'chart_table', x: 110, y: 70, islandId: 'coral' },
  { kind: 'harp_stand', x: 78, y: 28, islandId: 'pavilion' },
  // Far Isolated landmarks
  { kind: 'shipwreck', x: 24.5, y: 74.5, islandId: 'driftwood_shoal' },
  { kind: 'crate', x: 28, y: 79, islandId: 'driftwood_shoal' },
  { kind: 'sundial', x: 128, y: 20.5, islandId: 'solstice_spire' },
  { kind: 'crate', x: 13, y: 10, islandId: 'mirage_keys' },
  { kind: 'shipwreck', x: 7.5, y: 107.5, islandId: 'abyssal_arch' },
  { kind: 'sundial', x: 141, y: 108.5, islandId: 'eclipse_citadel' },
  // Decorative sea-rocks in deep water
  { kind: 'sea_rock', x: 61, y: 26 },
  { kind: 'sea_rock', x: 89, y: 34 },
  { kind: 'sea_rock', x: 32, y: 46 },
  { kind: 'sea_rock', x: 120, y: 51 },
  { kind: 'sea_rock', x: 59, y: 86 },
  { kind: 'sea_rock', x: 114, y: 85 },
  { kind: 'sea_rock', x: 26, y: 29 },
  { kind: 'sea_rock', x: 138, y: 56 },
  { kind: 'sea_rock', x: 46, y: 95 },
  { kind: 'sea_rock', x: 108, y: 12 },
  // Moored boats bobbing near major piers
  { kind: 'boat', x: 76, y: 64 },
  { kind: 'boat', x: 51, y: 35 },
  { kind: 'boat', x: 98, y: 35 },
  { kind: 'boat', x: 68, y: 69 },
  { kind: 'boat', x: 84, y: 68 },
  { kind: 'boat', x: 102, y: 65 },
  { kind: 'boat', x: 32, y: 75 },
  { kind: 'boat', x: 122, y: 28 },
  { kind: 'boat', x: 19, y: 18 },
  { kind: 'boat', x: 14, y: 101 },
  { kind: 'boat', x: 59, y: 102 },
  { kind: 'boat', x: 138, y: 101 },
  // Lush coastal pines framing islands
  { kind: 'pine', x: 69, y: 46 },
  { kind: 'pine', x: 83, y: 46 },
  { kind: 'pine', x: 69, y: 57 },
  { kind: 'pine', x: 72, y: 26 },
  { kind: 'pine', x: 80, y: 25 },
  { kind: 'pine', x: 41, y: 24 },
  { kind: 'pine', x: 51, y: 24 },
  { kind: 'pine', x: 100, y: 25 },
  { kind: 'pine', x: 43, y: 45 },
  { kind: 'pine', x: 109, y: 46 },
  { kind: 'pine', x: 42, y: 69 },
  { kind: 'pine', x: 64, y: 73 },
  { kind: 'pine', x: 106, y: 67 },
  { kind: 'pine', x: 114, y: 69 },
  { kind: 'pine', x: 26, y: 71 },
  { kind: 'pine', x: 8, y: 8 },
  { kind: 'pine', x: 56, y: 107 },
  { kind: 'pine', x: 145, y: 108 },
];
