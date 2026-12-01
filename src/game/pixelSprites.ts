import { Direction, EnemyKind, NpcId, QuestItemKind, TileType } from './types';

// High-craft 24x24 pixel-art sprite & tile baker + 32x32 expressive dialogue portraits.
// Baked once to offscreen canvases at startup for crisp zero-GC 60fps rendering.

function createCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  grid: string[],
  palette: Record<string, string>,
  ox = 0,
  oy = 0
): void {
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

export interface CharacterPalette {
  outline: string;
  skin: string;
  skinLight: string;
  skinShade: string;
  hair: string;
  hairHi: string;
  hat: string;
  hatHi: string;
  hatTrim: string;
  coat: string;
  coatHi: string;
  coatShade: string;
  accent: string;
  boots: string;
  eye: string;
  backdrop: string;
}

const CHARACTER_PALETTES: Record<'pip' | NpcId, CharacterPalette> = {
  pip: {
    outline: '#0b1220',
    skin: '#f5cfa8',
    skinLight: '#ffe5c8',
    skinShade: '#d4a379',
    hair: '#4e332c',
    hairHi: '#754e42',
    hat: '#234a73',
    hatHi: '#34699e',
    hatTrim: '#f5b041',
    coat: '#2d6491',
    coatHi: '#4283b5',
    coatShade: '#1c4061',
    accent: '#e86f51',
    boots: '#3d281e',
    eye: '#0e1624',
    backdrop: '#1a2e4a',
  },
  orin: {
    outline: '#0b1220',
    skin: '#f0cdb0',
    skinLight: '#ffe4cc',
    skinShade: '#cca07c',
    hair: '#dce6f0',
    hairHi: '#ffffff',
    hat: '#1c354f',
    hatHi: '#2d5178',
    hatTrim: '#f5b041',
    coat: '#223a57',
    coatHi: '#355780',
    coatShade: '#152538',
    accent: '#f5b041',
    boots: '#291d17',
    eye: '#0e1624',
    backdrop: '#1a2942',
  },
  barnaby: {
    outline: '#0b1220',
    skin: '#e6b691',
    skinLight: '#f7cfb0',
    skinShade: '#c28c65',
    hair: '#cfd9de',
    hairHi: '#edf4f7',
    hat: '#e0a938',
    hatHi: '#f7cb65',
    hatTrim: '#a87219',
    coat: '#287875',
    coatHi: '#3c9e9a',
    coatShade: '#195250',
    accent: '#f5d25d',
    boots: '#2b201c',
    eye: '#0e1624',
    backdrop: '#143342',
  },
  mira: {
    outline: '#0b1220',
    skin: '#f2c8a2',
    skinLight: '#ffe0c2',
    skinShade: '#d19e73',
    hair: '#9e3c2d',
    hairHi: '#c95842',
    hat: '#cc9135',
    hatHi: '#f0ba59',
    hatTrim: '#7de2e0',
    coat: '#6b4730',
    coatHi: '#8c6043',
    coatShade: '#472d1d',
    accent: '#f5b041',
    boots: '#2c1e16',
    eye: '#0e1624',
    backdrop: '#2e241b',
  },
  taro: {
    outline: '#0b1220',
    skin: '#f5d0ad',
    skinLight: '#ffe6cc',
    skinShade: '#d4a379',
    hair: '#2b2320',
    hairHi: '#4a3d37',
    hat: '#f7f1e3',
    hatHi: '#ffffff',
    hatTrim: '#d9ccb2',
    coat: '#d95b43',
    coatHi: '#f07960',
    coatShade: '#9e3826',
    accent: '#f5d27b',
    boots: '#3a271f',
    eye: '#0e1624',
    backdrop: '#361f1e',
  },
  nyx: {
    outline: '#0b1220',
    skin: '#ebd3c5',
    skinLight: '#fce9de',
    skinShade: '#c7a999',
    hair: '#9b7ed9',
    hairHi: '#c3adfc',
    hat: '#392959',
    hatHi: '#543d80',
    hatTrim: '#f0cc6e',
    coat: '#4a3673',
    coatHi: '#654d99',
    coatShade: '#2e204a',
    accent: '#c4b5fd',
    boots: '#211733',
    eye: '#0e1624',
    backdrop: '#1f1938',
  },
  flora: {
    outline: '#0b1220',
    skin: '#f2cba8',
    skinLight: '#ffe3c9',
    skinShade: '#cfa07a',
    hair: '#5c3c28',
    hairHi: '#85593c',
    hat: '#3f8a5c',
    hatHi: '#5db37d',
    hatTrim: '#f2b863',
    coat: '#2f6e49',
    coatHi: '#469667',
    coatShade: '#1d472f',
    accent: '#a6f2c0',
    boots: '#3b2b1e',
    eye: '#0e1624',
    backdrop: '#163327',
  },
  kael: {
    outline: '#0b1220',
    skin: '#d9a47e',
    skinLight: '#edbc98',
    skinShade: '#b37d57',
    hair: '#2c2930',
    hairHi: '#4f4a57',
    hat: '#524b59',
    hatHi: '#746c7d',
    hatTrim: '#f08c3a',
    coat: '#593629',
    coatHi: '#7a4b3a',
    coatShade: '#382018',
    accent: '#ffae52',
    boots: '#241b18',
    eye: '#0e1624',
    backdrop: '#2e1e19',
  },
  veyra: {
    outline: '#0b1220',
    skin: '#e0b08d',
    skinLight: '#f5caa9',
    skinShade: '#ba8866',
    hair: '#1e3547',
    hairHi: '#345a78',
    hat: '#275c85',
    hatHi: '#3e80b3',
    hatTrim: '#e8c468',
    coat: '#1f4f73',
    coatHi: '#32709e',
    coatShade: '#13334d',
    accent: '#7cd4f5',
    boots: '#242024',
    eye: '#0e1624',
    backdrop: '#142c42',
  },
  soren: {
    outline: '#0b1220',
    skin: '#f2cfb2',
    skinLight: '#ffe7d1',
    skinShade: '#cfa482',
    hair: '#d9a34a',
    hairHi: '#f7ca74',
    hat: '#7d2f52',
    hatHi: '#a64470',
    hatTrim: '#f7d97e',
    coat: '#632845',
    coatHi: '#8a3b62',
    coatShade: '#42192d',
    accent: '#f799be',
    boots: '#2e1d25',
    eye: '#0e1624',
    backdrop: '#30192b',
  },
  vane: {
    outline: '#0b1220',
    skin: '#e8bfa0',
    skinLight: '#f7d8be',
    skinShade: '#bf9273',
    hair: '#b8c4d1',
    hairHi: '#e1ebf5',
    hat: '#472028',
    hatHi: '#6b2e3a',
    hatTrim: '#f0b84a',
    coat: '#5c2630',
    coatHi: '#853846',
    coatShade: '#38151c',
    accent: '#ef5350',
    boots: '#1f1a1d',
    eye: '#0e1624',
    backdrop: '#2e151d',
  },
  // 6 Pure-Lore Townsfolk & Wayfarers
  pippin: {
    outline: '#0b1220',
    skin: '#e8bd98',
    skinLight: '#fad7b8',
    skinShade: '#bf926d',
    hair: '#e0e6eb',
    hairHi: '#ffffff',
    hat: '#4d6b53',
    hatHi: '#6b9173',
    hatTrim: '#d9a441',
    coat: '#4f5d75',
    coatHi: '#6d7f9e',
    coatShade: '#313b4d',
    accent: '#9be7e5',
    boots: '#2e221b',
    eye: '#0e1624',
    backdrop: '#1b2b38',
  },
  marta: {
    outline: '#0b1220',
    skin: '#f2ccb0',
    skinLight: '#ffe4cf',
    skinShade: '#cca081',
    hair: '#b8a9b8',
    hairHi: '#ded3de',
    hat: '#a34866',
    hatHi: '#cc6285',
    hatTrim: '#f7d97e',
    coat: '#823b56',
    coatHi: '#ab5475',
    coatShade: '#542336',
    accent: '#ffd6a5',
    boots: '#38252b',
    eye: '#0e1624',
    backdrop: '#301b29',
  },
  gulliver: {
    outline: '#0b1220',
    skin: '#f0c9a3',
    skinLight: '#ffe2c4',
    skinShade: '#c79c73',
    hair: '#785032',
    hairHi: '#a3714b',
    hat: '#3a7d8c',
    hatHi: '#56a3b5',
    hatTrim: '#f5f0e1',
    coat: '#2e6171',
    coatHi: '#468496',
    coatShade: '#1c3e4a',
    accent: '#fde08d',
    boots: '#29221d',
    eye: '#0e1624',
    backdrop: '#14303b',
  },
  cora: {
    outline: '#0b1220',
    skin: '#deab87',
    skinLight: '#f5c7a6',
    skinShade: '#b5805e',
    hair: '#2a2233',
    hairHi: '#4b3f59',
    hat: '#d9783b',
    hatHi: '#f59c5d',
    hatTrim: '#fff0b3',
    coat: '#b85a32',
    coatHi: '#db774b',
    coatShade: '#7d391c',
    accent: '#7be3b5',
    boots: '#2e211b',
    eye: '#0e1624',
    backdrop: '#302019',
  },
  bram: {
    outline: '#0b1220',
    skin: '#edd0b9',
    skinLight: '#ffe7d4',
    skinShade: '#c4a289',
    hair: '#5e4359',
    hairHi: '#85627e',
    hat: '#3b4a7d',
    hatHi: '#5569ad',
    hatTrim: '#f7cf6a',
    coat: '#2f3d69',
    coatHi: '#485b94',
    coatShade: '#1c2645',
    accent: '#c7b8ff',
    boots: '#1f1d29',
    eye: '#0e1624',
    backdrop: '#19203b',
  },
  zelda: {
    outline: '#0b1220',
    skin: '#cfa180',
    skinLight: '#e6ba9a',
    skinShade: '#a6795a',
    hair: '#7d8c74',
    hairHi: '#a8b89e',
    hat: '#4d663a',
    hatHi: '#6b8c52',
    hatTrim: '#d9c27e',
    coat: '#425937',
    coatHi: '#5f7d50',
    coatShade: '#283820',
    accent: '#a6f2c0',
    boots: '#29241a',
    eye: '#0e1624',
    backdrop: '#1c2b1c',
  },
};

function makeSpritePalette(p: CharacterPalette): Record<string, string> {
  return {
    O: p.outline,
    S: p.skin,
    L: p.skinLight,
    s: p.skinShade,
    H: p.hair,
    h: p.hairHi,
    T: p.hat,
    u: p.hatHi,
    t: p.hatTrim,
    C: p.coat,
    q: p.coatHi,
    c: p.coatShade,
    A: p.accent,
    B: p.boots,
    E: p.eye,
    W: '#ffffff',
  };
}

// High-detail 24x24 RPG character sprites with highlights, shading, scarves, and 3-frame gait
function buildCharacter24(
  facing: Direction,
  step: 0 | 1 | 2,
  hasBeard: boolean,
  hasGoggles: boolean
): string[] {
  const feet =
    step === 0
      ? [
          '......OOOO....OOOO......',
          '......OBBO....OBBO......',
          '......OOOO....OOOO......',
        ]
      : step === 1
      ? [
          '.....OOOO......OOOO.....',
          '.....OBBO......OBBO.....',
          '.....OOOO......OOOO.....',
        ]
      : [
          '.......OOOO..OOOO.......',
          '.......OBBO..OBBO.......',
          '.......OOOO..OOOO.......',
        ];

  const hatTrimRow = hasGoggles
    ? '....OTtWWttWWtTTTO......'
    : '....OTttttttttttTO......';

  if (facing === 'up') {
    return [
      '.......OOOOOOOOOO.......',
      '.....OOTuuuuuuuTOO......',
      '....OTuuTTTTTTTTTTO.....',
      '....OTTTTTTTTTTTTTO.....',
      '....OTtttttttttttTO.....',
      '....OHhHHHHHHHHHHHO.....',
      '....OHHHHHHHHHHHHHO.....',
      '.....OHHHHHHHHHHHO......',
      '......OHHHHHHHHHHO......',
      '.....OOAAAAAAAAAAOO.....',
      '....OqqCCCCCCCCCCqqO....',
      '....OqCCCCCCCCCCCCqO....',
      '...OqqCCCccccccCCCqqO...',
      '...OqCCCCccccccCCCCqO...',
      '...OcCCCCccccccCCCCcO...',
      '...OcCCCCccccccCCCCcO...',
      '....OcccccccccccccCO....',
      '....OccccccccccccccO....',
      '.....OccccccccccccO.....',
      '.....OOOOOOOOOOOOOO.....',
      ...feet,
      '........................',
    ];
  }

  if (facing === 'left') {
    const jawRow = hasBeard ? '....OSSSSHHHHHHHHHO.....' : '....OsSSssHHHHHHHHO.....';
    return [
      '.......OOOOOOOOOO.......',
      '.....OOTuuuuuuuTOO......',
      '....OTuuTTTTTTTTTTO.....',
      '....OTTTTTTTTTTTTTO.....',
      hatTrimRow,
      '....OSSSSHHHHHHHHHO.....',
      '....OLESSsHHHHHHHHO.....',
      '....OSSSSsHHHHHHHHO.....',
      jawRow,
      '.....OOAAAAAAAAAAOO.....',
      '.....OqCCCCCCCCCCqO.....',
      '....OAAqCCCccccCCqO.....',
      '....OqqCCCCccccCCCqO....',
      '....OqCCCCCccccCCCcO....',
      '....OcCCCCCccccCCCcO....',
      '.....OcCCCCccccCCcO.....',
      '.....OccccccccccccO.....',
      '.....OccccccccccccO.....',
      '......OccccccccccO......',
      '......OOOOOOOOOOOO......',
      ...feet,
      '........................',
    ];
  }

  if (facing === 'right') {
    const jawRow = hasBeard ? '....OHHHHHHHHHSSSSO.....' : '....OHHHHHHHHssSSsO.....';
    return [
      '.......OOOOOOOOOO.......',
      '.....OOTuuuuuuuTOO......',
      '....OTuuTTTTTTTTTTO.....',
      '....OTTTTTTTTTTTTTO.....',
      hatTrimRow,
      '....OHHHHHHHHHSSSSO.....',
      '....OHHHHHHHHsSSELO.....',
      '....OHHHHHHHHsSSSSO.....',
      jawRow,
      '.....OOAAAAAAAAAAOO.....',
      '.....OqCCCCCCCCCCqO.....',
      '....OqCCccccCCCqAAO.....',
      '....OqCCCccccCCCCqqO....',
      '....OcCCCccccCCCCCqO....',
      '....OcCCCccccCCCCCcO....',
      '.....OcCCccccCCCCcO.....',
      '.....OccccccccccccO.....',
      '.....OccccccccccccO.....',
      '......OccccccccccO......',
      '......OOOOOOOOOOOO......',
      ...feet,
      '........................',
    ];
  }

  // facing down
  const chinRow = hasBeard ? '....OHHHHHHHHHHHHHO.....' : '.....OsSSSSSSSSSSsO.....';
  const mouthRow = hasBeard ? '.....OHhHHHHHHHHHO......' : '......OssSSSSSSssO......';
  return [
    '.......OOOOOOOOOO.......',
    '.....OOTuuuuuuuTOO......',
    '....OTuuTTTTTTTTTTO.....',
    '....OTTTTTTTTTTTTTO.....',
    hatTrimRow,
    '....OHhSSSSSSSSSSHO.....',
    '....OHSLESSSSSESLHO.....',
    '....OHSSSSSSSSSSSHO.....',
    chinRow,
    mouthRow,
    '.....OOAAAAAAAAAAOO.....',
    '....OqqCCAACCAACCqqO....',
    '...OqqCCcAACCAAcCCqqO...',
    '...OqCCCccccccccCCCqO...',
    '...OqCCCccccccccCCCqO...',
    '...OcCCCccccccccCCCcO...',
    '....OcccCCCCCCCCcccO....',
    '....OccccccccccccccO....',
    '.....OccccccccccccO.....',
    '.....OOOOOOOOOOOOOO.....',
    ...feet,
    '........................',
  ];
}

// Detailed 32x32 expressive pixel-art dialogue portraits for all 9 islanders
export function renderPortraitToCanvas(canvas: HTMLCanvasElement, speakerId: NpcId): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;

  const p = CHARACTER_PALETTES[speakerId];
  // Layered warm dusk frame backdrop
  ctx.fillStyle = '#0c1422';
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = p.backdrop;
  ctx.fillRect(1, 1, 30, 30);
  // Subtle twilight window glow behind character
  ctx.fillStyle = 'rgba(255, 232, 168, 0.08)';
  ctx.fillRect(4, 3, 24, 16);
  ctx.fillStyle = 'rgba(255, 232, 168, 0.14)';
  ctx.fillRect(8, 5, 16, 10);

  // Draw crisp 32x32 bust portrait programmatically with pixel accuracy
  const hasBeard =
    speakerId === 'orin' ||
    speakerId === 'barnaby' ||
    speakerId === 'kael' ||
    speakerId === 'vane' ||
    speakerId === 'pippin' ||
    speakerId === 'zelda';
  const hasGoggles = speakerId === 'mira' || speakerId === 'gulliver';
  const tallHat = speakerId === 'taro';
  const hooded = speakerId === 'nyx';
  const floral = speakerId === 'flora' || speakerId === 'marta';
  const feathered = speakerId === 'soren' || speakerId === 'bram';

  // Coat & shoulders
  ctx.fillStyle = p.outline;
  ctx.fillRect(4, 21, 24, 11);
  ctx.fillStyle = p.coat;
  ctx.fillRect(5, 22, 22, 10);
  ctx.fillStyle = p.coatHi;
  ctx.fillRect(6, 22, 6, 10);
  ctx.fillStyle = p.coatShade;
  ctx.fillRect(21, 22, 6, 10);

  // Scarf / collar / apron accent
  ctx.fillStyle = p.outline;
  ctx.fillRect(9, 20, 14, 5);
  ctx.fillStyle = p.accent;
  ctx.fillRect(10, 21, 12, 3);
  if (speakerId === 'taro') {
    ctx.fillStyle = '#f7f1e3';
    ctx.fillRect(10, 24, 12, 8);
    ctx.fillStyle = '#d9ccb2';
    ctx.fillRect(11, 24, 2, 8);
  } else {
    ctx.fillStyle = p.hatTrim;
    ctx.fillRect(15, 24, 2, 7);
  }

  // Neck
  ctx.fillStyle = p.skinShade;
  ctx.fillRect(13, 18, 6, 3);

  // Hair / Hood back layer
  ctx.fillStyle = p.outline;
  ctx.fillRect(7, 6, 18, 15);
  ctx.fillStyle = hooded ? p.hat : p.hair;
  ctx.fillRect(8, 7, 16, 13);
  ctx.fillStyle = hooded ? p.hatHi : p.hairHi;
  ctx.fillRect(9, 8, 4, 8);

  // Face oval
  ctx.fillStyle = p.skin;
  ctx.fillRect(10, 9, 12, 10);
  ctx.fillStyle = p.skinLight;
  ctx.fillRect(11, 10, 4, 6);
  ctx.fillStyle = p.skinShade;
  ctx.fillRect(19, 10, 3, 8);
  ctx.fillRect(11, 18, 10, 1);

  // Rosy cheeks
  ctx.fillStyle = 'rgba(232, 111, 81, 0.35)';
  ctx.fillRect(10, 15, 2, 1);
  ctx.fillRect(20, 15, 2, 1);

  // Expressive eyes with white catchlights
  ctx.fillStyle = p.eye;
  ctx.fillRect(12, 12, 2, 3);
  ctx.fillRect(18, 12, 2, 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(12, 12, 1, 1);
  ctx.fillRect(18, 12, 1, 1);

  // Eyebrows
  ctx.fillStyle = p.hair;
  ctx.fillRect(11, 11, 3, 1);
  ctx.fillRect(18, 11, 3, 1);

  // Mouth / Beard
  if (hasBeard) {
    ctx.fillStyle = p.outline;
    ctx.fillRect(9, 16, 14, 6);
    ctx.fillStyle = p.hair;
    ctx.fillRect(10, 16, 12, 5);
    ctx.fillStyle = p.hairHi;
    ctx.fillRect(11, 17, 4, 2);
    // Mustache opening
    ctx.fillStyle = p.skinShade;
    ctx.fillRect(14, 17, 4, 1);
  } else {
    ctx.fillStyle = p.skinShade;
    ctx.fillRect(14, 16, 4, 1);
    ctx.fillStyle = '#9c4e43';
    ctx.fillRect(15, 16, 2, 1);
  }

  // Headwear / signature craft accessories
  if (tallHat) {
    // Chef Taro tall pleated toque
    ctx.fillStyle = p.outline;
    ctx.fillRect(7, 1, 18, 9);
    ctx.fillStyle = p.hat;
    ctx.fillRect(8, 2, 16, 7);
    ctx.fillStyle = p.hatHi;
    ctx.fillRect(9, 2, 5, 5);
    ctx.fillStyle = p.hatTrim;
    ctx.fillRect(8, 8, 16, 2);
  } else if (hasGoggles) {
    // Mira's brass workshop goggles perched on hair
    ctx.fillStyle = p.outline;
    ctx.fillRect(8, 5, 16, 5);
    ctx.fillStyle = p.hat;
    ctx.fillRect(9, 6, 14, 3);
    ctx.fillStyle = p.hatTrim;
    ctx.fillRect(10, 6, 4, 3);
    ctx.fillRect(18, 6, 4, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(11, 7, 1, 1);
    ctx.fillRect(19, 7, 1, 1);
  } else {
    // Crafted cap, hood, or brimmed hat
    ctx.fillStyle = p.outline;
    ctx.fillRect(6, 3, 20, 7);
    ctx.fillStyle = p.hat;
    ctx.fillRect(7, 4, 18, 5);
    ctx.fillStyle = p.hatHi;
    ctx.fillRect(8, 4, 6, 3);
    ctx.fillStyle = p.hatTrim;
    ctx.fillRect(7, 8, 18, 2);
    if (floral) {
      // Blossom tucked into Flora's botanist hat
      ctx.fillStyle = '#ff9cb5';
      ctx.fillRect(21, 5, 3, 3);
      ctx.fillStyle = '#fff0b3';
      ctx.fillRect(22, 6, 1, 1);
    }
    if (feathered) {
      // Bard feather plume
      ctx.fillStyle = '#f7d97e';
      ctx.fillRect(22, 2, 3, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(23, 2, 1, 3);
    }
  }
}

export interface SpriteAtlas {
  tiles: Record<TileType, HTMLCanvasElement[]>;
  characters: Record<'pip' | NpcId, Record<Direction, HTMLCanvasElement[]>>;
  enemies: Record<EnemyKind, HTMLCanvasElement[]>;
  shell: HTMLCanvasElement;
  questItems: Record<QuestItemKind, HTMLCanvasElement>;
  lanternUnlit: HTMLCanvasElement;
  lanternLit: HTMLCanvasElement;
  pine: HTMLCanvasElement;
  boat: HTMLCanvasElement;
  crate: HTMLCanvasElement;
  sundial: HTMLCanvasElement;
  oven: HTMLCanvasElement;
  telescope: HTMLCanvasElement;
  signpost: HTMLCanvasElement;
  lighthouse: HTMLCanvasElement;
  anvil: HTMLCanvasElement;
  greenhousePlanter: HTMLCanvasElement;
  harpStand: HTMLCanvasElement;
  chartTable: HTMLCanvasElement;
  fountain: HTMLCanvasElement;
  helicopter: HTMLCanvasElement;
  ferryBoat: HTMLCanvasElement;
  ferryPost: HTMLCanvasElement;
  shipwreck: HTMLCanvasElement;
  seaRock: HTMLCanvasElement;
}

function bakeTile(drawFn: (ctx: CanvasRenderingContext2D, frame: number) => void, frames = 1): HTMLCanvasElement[] {
  const arr: HTMLCanvasElement[] = [];
  for (let f = 0; f < frames; f++) {
    const c = createCanvas(24, 24);
    const ctx = c.getContext('2d')!;
    drawFn(ctx, f);
    arr.push(c);
  }
  return arr;
}

export function buildSpriteAtlas(): SpriteAtlas {
  const tiles: Record<TileType, HTMLCanvasElement[]> = {
    deep_water: bakeTile((ctx, f) => {
      ctx.fillStyle = '#0f213b';
      ctx.fillRect(0, 0, 24, 24);
      ctx.fillStyle = '#142b4d';
      ctx.fillRect(0, 10, 24, 14);
      ctx.fillStyle = '#19355e';
      ctx.fillRect(0, 18, 24, 6);
      const shift = f * 6;
      ctx.fillStyle = '#204575';
      ctx.fillRect((2 + shift) % 24, 4, 9, 2);
      ctx.fillRect((13 + shift) % 24, 14, 8, 2);
      ctx.fillStyle = '#3367a3';
      ctx.fillRect((4 + shift) % 24, 4, 4, 1);
      ctx.fillRect((15 + shift) % 24, 14, 4, 1);
      // Shimmering twilight wave glints
      ctx.fillStyle = '#7bb8eb';
      ctx.fillRect((5 + shift) % 24, 4, 2, 1);
      ctx.fillRect((16 + shift) % 24, 14, 1, 1);
    }, 4),

    shallow_water: bakeTile((ctx, f) => {
      ctx.fillStyle = '#1a4369';
      ctx.fillRect(0, 0, 24, 24);
      // Submerged sandy shoal tone
      ctx.fillStyle = '#22557d';
      ctx.fillRect(0, 6, 24, 14);
      ctx.fillStyle = '#2b678f';
      const shift = f * 4;
      ctx.fillRect((1 + shift) % 24, 3, 10, 2);
      ctx.fillRect((11 + shift) % 24, 11, 9, 2);
      ctx.fillRect((4 + shift) % 24, 19, 10, 2);
      ctx.fillStyle = '#5ab0c7';
      ctx.fillRect((2 + shift) % 24, 3, 5, 1);
      ctx.fillRect((13 + shift) % 24, 11, 4, 1);
      ctx.fillStyle = '#b4f0f5';
      ctx.fillRect((3 + shift) % 24, 3, 2, 1);
      ctx.fillRect((15 + shift) % 24, 11, 1, 1);
    }, 4),

    tide_pool: bakeTile((ctx, f) => {
      ctx.fillStyle = '#d6ba8b';
      ctx.fillRect(0, 0, 24, 24);
      ctx.fillStyle = '#b39564';
      ctx.fillRect(3, 4, 18, 16);
      ctx.fillStyle = '#235e80';
      ctx.fillRect(5, 6, 14, 12);
      ctx.fillStyle = '#4aa6c2';
      ctx.fillRect(7, 8, 10, 8);
      ctx.fillStyle = '#b8f7f5';
      ctx.fillRect(8 + (f % 2) * 2, 9, 4, 2);
      // Coral starfish + tiny pebble
      ctx.fillStyle = '#e86f51';
      ctx.fillRect(14, 13, 3, 3);
      ctx.fillStyle = '#ffb6a3';
      ctx.fillRect(15, 14, 1, 1);
    }, 2),

    sand: bakeTile((ctx, v) => {
      ctx.fillStyle = '#d9be8f';
      ctx.fillRect(0, 0, 24, 24);
      // Soft wind-blown sand ripples
      ctx.fillStyle = '#ccb07e';
      ctx.fillRect((2 + v * 5) % 18, 4, 5, 2);
      ctx.fillRect((13 + v * 3) % 17, 11, 6, 2);
      ctx.fillRect((6 + v * 4) % 16, 18, 6, 2);
      ctx.fillStyle = '#edd5a8';
      ctx.fillRect((4 + v * 5) % 19, 3, 4, 1);
      ctx.fillRect((15 + v * 3) % 19, 10, 3, 1);
      ctx.fillRect((8 + v * 4) % 18, 17, 3, 1);
      if (v === 1) {
        // Tiny pink scallop shell embedded in sand
        ctx.fillStyle = '#c48f7c';
        ctx.fillRect(17, 6, 3, 2);
        ctx.fillStyle = '#f5d5c8';
        ctx.fillRect(18, 6, 1, 1);
      } else if (v === 2) {
        // Coastal dark pebble cluster
        ctx.fillStyle = '#99825c';
        ctx.fillRect(5, 13, 2, 2);
        ctx.fillRect(8, 14, 2, 1);
      } else if (v === 3) {
        // Driftwood splinter
        ctx.fillStyle = '#8f6b47';
        ctx.fillRect(12, 19, 5, 2);
        ctx.fillStyle = '#b38c62';
        ctx.fillRect(13, 19, 3, 1);
      }
    }, 4),

    grass: bakeTile((ctx, v) => {
      ctx.fillStyle = '#366850';
      ctx.fillRect(0, 0, 24, 24);
      // Subtle sun-dappled turf patch
      if (v === 1 || v === 3) {
        ctx.fillStyle = '#3d7358';
        ctx.fillRect(2 + v * 2, 3, 10, 9);
      }
      ctx.fillStyle = '#478263';
      ctx.fillRect((3 + v * 4) % 20, 4, 2, 3);
      ctx.fillRect((5 + v * 4) % 20, 5, 1, 2);
      ctx.fillRect((16 + v * 3) % 20, 10, 2, 3);
      ctx.fillRect((18 + v * 3) % 20, 11, 1, 2);
      ctx.fillRect((8 + v * 5) % 20, 17, 2, 3);
      ctx.fillStyle = '#29523e';
      ctx.fillRect((11 + v * 3) % 19, 4, 3, 2);
      ctx.fillRect((2 + v * 5) % 19, 15, 3, 2);
      ctx.fillRect((18 + v * 2) % 19, 20, 3, 2);
      ctx.fillStyle = '#5ea37c';
      ctx.fillRect((4 + v * 4) % 20, 4, 1, 1);
      ctx.fillRect((17 + v * 3) % 20, 10, 1, 1);
      if (v === 2) {
        // Tiny clover blossom
        ctx.fillStyle = '#d4e8c5';
        ctx.fillRect(13, 14, 2, 2);
      } else if (v === 3) {
        // Mossy meadow stone
        ctx.fillStyle = '#596b78';
        ctx.fillRect(6, 10, 3, 2);
        ctx.fillStyle = '#7d92a1';
        ctx.fillRect(6, 10, 2, 1);
      }
    }, 4),

    flowers: bakeTile((ctx, v) => {
      ctx.fillStyle = '#366850';
      ctx.fillRect(0, 0, 24, 24);
      ctx.fillStyle = '#478263';
      ctx.fillRect(4, 8, 2, 4);
      ctx.fillRect(16, 14, 2, 4);
      ctx.fillRect(11, 4, 2, 4);
      const sx = v === 0 ? 0 : 2;
      ctx.fillStyle = '#f5d27b';
      ctx.fillRect(3 + sx, 5, 4, 4);
      ctx.fillStyle = '#fff5cc';
      ctx.fillRect(4 + sx, 6, 2, 2);

      ctx.fillStyle = v === 0 ? '#f07c67' : '#a991f5';
      ctx.fillRect(15 - sx, 11, 4, 4);
      ctx.fillStyle = v === 0 ? '#ffd1c4' : '#e5dcff';
      ctx.fillRect(16 - sx, 12, 2, 2);

      ctx.fillStyle = '#d7e8f5';
      ctx.fillRect(10, 2 + sx, 4, 3);
      ctx.fillStyle = '#f5b041';
      ctx.fillRect(11, 3 + sx, 2, 1);
    }, 2),

    cobble: bakeTile((ctx, v) => {
      ctx.fillStyle = '#364254';
      ctx.fillRect(0, 0, 24, 24);
      const stones = [
        [1, 1, 10, 9],
        [13, 1, 10, 9],
        [0, 12, 6, 10],
        [8, 12, 10, 10],
        [20, 12, 4, 10],
      ];
      for (let i = 0; i < stones.length; i++) {
        const [x, y, w, h] = stones[i];
        ctx.fillStyle = (i + v) % 3 === 0 ? '#596b85' : '#50617a';
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = '#6d82a1';
        ctx.fillRect(x + 1, y + 1, Math.max(1, w - 2), 2);
        ctx.fillStyle = '#3f4d63';
        ctx.fillRect(x, y + h - 2, w, 2);
      }
      if (v === 1) {
        // Subtle moss tuft in mortar seam
        ctx.fillStyle = '#447d60';
        ctx.fillRect(11, 9, 2, 3);
      } else if (v === 2) {
        // Warm lantern-lit stone highlight fleck
        ctx.fillStyle = '#7e94b5';
        ctx.fillRect(10, 14, 3, 2);
      }
    }, 3),

    wood_pier: bakeTile((ctx) => {
      ctx.fillStyle = '#523421';
      ctx.fillRect(0, 0, 24, 24);
      for (let py = 1; py < 24; py += 6) {
        ctx.fillStyle = '#7d5438';
        ctx.fillRect(0, py, 24, 5);
        ctx.fillStyle = '#966848';
        ctx.fillRect(0, py, 24, 1);
        ctx.fillStyle = '#66432b';
        ctx.fillRect(6, py + 2, 5, 1);
        ctx.fillRect(16, py + 3, 4, 1);
        // Iron bolts
        ctx.fillStyle = '#292226';
        ctx.fillRect(2, py + 2, 2, 2);
        ctx.fillRect(20, py + 2, 2, 2);
      }
    }),

    bridge: bakeTile((ctx) => {
      ctx.fillStyle = '#4f3220';
      ctx.fillRect(0, 0, 24, 24);
      for (let px = 1; px < 24; px += 6) {
        ctx.fillStyle = '#8c6141';
        ctx.fillRect(px, 3, 5, 18);
        ctx.fillStyle = '#a87852';
        ctx.fillRect(px, 3, 1, 18);
      }
      // Top & bottom rope handrails
      ctx.fillStyle = '#c49b66';
      ctx.fillRect(0, 1, 24, 2);
      ctx.fillRect(0, 21, 24, 2);
      ctx.fillStyle = '#5c3c26';
      ctx.fillRect(2, 0, 3, 4);
      ctx.fillRect(19, 0, 3, 4);
      ctx.fillRect(2, 20, 3, 4);
      ctx.fillRect(19, 20, 3, 4);
    }),

    cliff: bakeTile((ctx) => {
      ctx.fillStyle = '#283142';
      ctx.fillRect(0, 0, 24, 24);
      ctx.fillStyle = '#46546e';
      ctx.fillRect(1, 1, 22, 9);
      ctx.fillStyle = '#607191';
      ctx.fillRect(2, 2, 20, 3);
      ctx.fillStyle = '#343f54';
      ctx.fillRect(0, 11, 24, 13);
      ctx.fillStyle = '#1f2636';
      ctx.fillRect(5, 13, 2, 11);
      ctx.fillRect(16, 12, 2, 12);
      ctx.fillStyle = '#46546e';
      ctx.fillRect(8, 15, 6, 4);
    }),

    wall: bakeTile((ctx) => {
      ctx.fillStyle = '#e3d6be';
      ctx.fillRect(0, 0, 24, 24);
      // Stone wainscoting base
      ctx.fillStyle = '#8d8274';
      ctx.fillRect(0, 18, 24, 6);
      ctx.fillStyle = '#6b6257';
      ctx.fillRect(0, 22, 24, 2);
      // Timber beams
      ctx.fillStyle = '#694a34';
      ctx.fillRect(0, 0, 3, 24);
      ctx.fillRect(21, 0, 3, 24);
      ctx.fillRect(0, 0, 24, 2);
      // Warm glowing paned window + flower box
      ctx.fillStyle = '#2d1f17';
      ctx.fillRect(6, 5, 12, 10);
      ctx.fillStyle = '#f5b841';
      ctx.fillRect(7, 6, 10, 8);
      ctx.fillStyle = '#fff2bd';
      ctx.fillRect(8, 7, 3, 3);
      ctx.fillStyle = '#2d1f17';
      ctx.fillRect(11, 6, 2, 8);
      ctx.fillRect(7, 9, 10, 2);
      // Window box sill
      ctx.fillStyle = '#5c3c26';
      ctx.fillRect(5, 15, 14, 3);
      ctx.fillStyle = '#4b8f64';
      ctx.fillRect(6, 14, 12, 2);
      ctx.fillStyle = '#f07c67';
      ctx.fillRect(8, 14, 2, 1);
      ctx.fillRect(14, 14, 2, 1);
    }),

    roof_red: bakeTile((ctx) => {
      ctx.fillStyle = '#99362b';
      ctx.fillRect(0, 0, 24, 24);
      for (let y = 1; y < 24; y += 6) {
        ctx.fillStyle = '#bd4a3a';
        ctx.fillRect(0, y, 24, 3);
        ctx.fillStyle = '#d15e4b';
        ctx.fillRect(2, y, 20, 1);
        ctx.fillStyle = '#6e231b';
        ctx.fillRect(0, y + 4, 24, 1);
      }
    }),

    roof_blue: bakeTile((ctx) => {
      ctx.fillStyle = '#274566';
      ctx.fillRect(0, 0, 24, 24);
      for (let y = 1; y < 24; y += 6) {
        ctx.fillStyle = '#38608c';
        ctx.fillRect(0, y, 24, 3);
        ctx.fillStyle = '#4e7eb0';
        ctx.fillRect(2, y, 20, 1);
        ctx.fillStyle = '#1b314a';
        ctx.fillRect(0, y + 4, 24, 1);
      }
    }),

    roof_brass: bakeTile((ctx) => {
      ctx.fillStyle = '#8c6427';
      ctx.fillRect(0, 0, 24, 24);
      for (let y = 1; y < 24; y += 6) {
        ctx.fillStyle = '#b88839';
        ctx.fillRect(0, y, 24, 3);
        ctx.fillStyle = '#d6a54f';
        ctx.fillRect(2, y, 20, 1);
        ctx.fillStyle = '#5c4016';
        ctx.fillRect(0, y + 4, 24, 1);
      }
    }),

    roof_green: bakeTile((ctx) => {
      // Sunlit botanical glasshouse panes with iron mullions
      ctx.fillStyle = '#2a634b';
      ctx.fillRect(0, 0, 24, 24);
      ctx.fillStyle = '#52a37f';
      ctx.fillRect(2, 2, 8, 8);
      ctx.fillRect(14, 2, 8, 8);
      ctx.fillRect(2, 14, 8, 8);
      ctx.fillRect(14, 14, 8, 8);
      // Glass sheen diagonal highlight
      ctx.fillStyle = '#9be8c3';
      ctx.fillRect(3, 3, 4, 2);
      ctx.fillRect(15, 3, 4, 2);
      ctx.fillRect(3, 15, 4, 2);
      ctx.fillRect(15, 15, 4, 2);
      ctx.fillStyle = '#1b4032';
      ctx.fillRect(0, 11, 24, 2);
      ctx.fillRect(11, 0, 2, 24);
    }),

    lighthouse_base: bakeTile((ctx) => {
      ctx.fillStyle = '#4c5b70';
      ctx.fillRect(0, 0, 24, 24);
      ctx.fillStyle = '#687a94';
      ctx.fillRect(1, 1, 22, 20);
      ctx.fillStyle = '#7e91ad';
      ctx.fillRect(2, 2, 20, 3);
      ctx.fillStyle = '#333e4f';
      ctx.fillRect(0, 21, 24, 3);
    }),

    helipad: bakeTile((ctx) => {
      // High-contrast asphalt landing pad with yellow aviation hazard corners
      ctx.fillStyle = '#2c3545';
      ctx.fillRect(0, 0, 24, 24);
      ctx.fillStyle = '#384457';
      ctx.fillRect(1, 1, 22, 22);
      ctx.fillStyle = '#f5c542';
      ctx.fillRect(1, 1, 5, 2);
      ctx.fillRect(1, 1, 2, 5);
      ctx.fillRect(18, 1, 5, 2);
      ctx.fillRect(21, 1, 2, 5);
      ctx.fillRect(1, 21, 5, 2);
      ctx.fillRect(1, 18, 2, 5);
      ctx.fillRect(18, 21, 5, 2);
      ctx.fillRect(21, 18, 2, 5);
      // Inner landing circle arc marks
      ctx.fillStyle = '#d4a65a';
      ctx.fillRect(8, 5, 8, 2);
      ctx.fillRect(8, 17, 8, 2);
      ctx.fillRect(8, 7, 2, 10);
      ctx.fillRect(14, 7, 2, 10);
      ctx.fillRect(8, 11, 8, 2);
    }),
  };

  // All 17 Characters (Pip + 10 Islanders + 6 Pure-Lore Townsfolk) at 24x24
  const charIds: ('pip' | NpcId)[] = [
    'pip',
    'orin',
    'barnaby',
    'mira',
    'taro',
    'nyx',
    'flora',
    'kael',
    'veyra',
    'soren',
    'vane',
    'pippin',
    'marta',
    'gulliver',
    'cora',
    'bram',
    'zelda',
  ];
  const dirs: Direction[] = ['down', 'up', 'left', 'right'];
  const characters = {} as SpriteAtlas['characters'];

  for (const id of charIds) {
    const pal = makeSpritePalette(CHARACTER_PALETTES[id]);
    const hasBeard =
      id === 'orin' ||
      id === 'barnaby' ||
      id === 'kael' ||
      id === 'vane' ||
      id === 'pippin' ||
      id === 'zelda';
    const hasGoggles = id === 'mira' || id === 'gulliver';
    characters[id] = { down: [], up: [], left: [], right: [] };
    for (const d of dirs) {
      for (const step of [0, 1, 2] as const) {
        const c = createCanvas(24, 24);
        const ctx = c.getContext('2d')!;
        drawGrid(ctx, buildCharacter24(d, step, hasBeard, hasGoggles), pal);
        characters[id][d].push(c);
      }
    }
  }

  // Pearl Tide Shell (20x20)
  const shell = createCanvas(20, 20);
  const sctx = shell.getContext('2d')!;
  sctx.fillStyle = '#0c1524';
  sctx.beginPath();
  sctx.arc(10, 10, 7, 0, Math.PI * 2);
  sctx.fill();
  sctx.fillStyle = '#5bc0be';
  sctx.beginPath();
  sctx.arc(10, 10, 5.5, 0, Math.PI * 2);
  sctx.fill();
  sctx.fillStyle = '#a8f0ee';
  sctx.fillRect(7, 6, 4, 3);
  sctx.fillStyle = '#ffffff';
  sctx.fillRect(8, 7, 2, 1);
  sctx.fillStyle = '#2d7a78';
  sctx.fillRect(9, 10, 4, 2);

  // Side Quest Pickups (20x20)
  const makeLens = () => {
    const c = createCanvas(20, 20);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#0c1524';
    ctx.beginPath();
    ctx.arc(10, 10, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d49a3a';
    ctx.beginPath();
    ctx.arc(10, 10, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6ec8f5';
    ctx.beginPath();
    ctx.arc(10, 10, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(8, 7, 2, 2);
    return c;
  };

  const makeSeaGlass = () => {
    const c = createCanvas(20, 20);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#0c1524';
    ctx.beginPath();
    ctx.moveTo(10, 2);
    ctx.lineTo(17, 10);
    ctx.lineTo(10, 18);
    ctx.lineTo(3, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#47c97e';
    ctx.beginPath();
    ctx.moveTo(10, 4);
    ctx.lineTo(15, 10);
    ctx.lineTo(10, 16);
    ctx.lineTo(5, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c4ffdc';
    ctx.fillRect(8, 7, 3, 3);
    return c;
  };

  const makeTuningKey = () => {
    const c = createCanvas(20, 20);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#0c1524';
    ctx.fillRect(7, 3, 6, 14);
    ctx.fillRect(4, 3, 12, 5);
    ctx.fillStyle = '#f5b841';
    ctx.fillRect(8, 4, 4, 12);
    ctx.fillRect(5, 4, 10, 3);
    ctx.fillStyle = '#fff5cc';
    ctx.fillRect(6, 5, 4, 1);
    return c;
  };

  const questItems: Record<QuestItemKind, HTMLCanvasElement> = {
    lens: makeLens(),
    seaglass: makeSeaGlass(),
    tuning_key: makeTuningKey(),
  };

  // Detailed 24x32 Wrought-Iron Harbor Lanterns
  const makeLantern = (lit: boolean) => {
    const c = createCanvas(24, 32);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#0d1522';
    ctx.fillRect(10, 12, 4, 17);
    ctx.fillRect(7, 27, 10, 4);
    ctx.fillRect(6, 3, 12, 10);
    ctx.fillRect(8, 1, 8, 3);
    ctx.fillStyle = '#42526b';
    ctx.fillRect(11, 13, 2, 15);
    ctx.fillRect(8, 28, 8, 2);
    ctx.fillRect(7, 4, 10, 2);
    ctx.fillStyle = lit ? '#f5b041' : '#586980';
    ctx.fillRect(8, 6, 8, 6);
    ctx.fillStyle = lit ? '#fff5cc' : '#7487a1';
    ctx.fillRect(10, 7, 4, 4);
    return c;
  };

  // Detailed 32x42 Multi-layered Coastal Pine Tree
  const pine = createCanvas(32, 42);
  const pctx = pine.getContext('2d')!;
  // Trunk
  pctx.fillStyle = '#0c1522';
  pctx.fillRect(12, 29, 8, 12);
  pctx.fillStyle = '#6b4730';
  pctx.fillRect(13, 30, 6, 10);
  pctx.fillStyle = '#4a3020';
  pctx.fillRect(16, 30, 3, 10);
  // 3 Layered pine bough tiers with highlight & shadow
  const tiers = [
    { y: 20, w: 28, h: 12 },
    { y: 11, w: 22, h: 11 },
    { y: 3, w: 14, h: 10 },
  ];
  for (const t of tiers) {
    const x = Math.floor((32 - t.w) / 2);
    pctx.fillStyle = '#0c1820';
    pctx.beginPath();
    pctx.moveTo(16, t.y - 2);
    pctx.lineTo(x + t.w + 1, t.y + t.h);
    pctx.lineTo(x - 1, t.y + t.h);
    pctx.closePath();
    pctx.fill();

    pctx.fillStyle = '#255444';
    pctx.beginPath();
    pctx.moveTo(16, t.y);
    pctx.lineTo(x + t.w - 1, t.y + t.h - 1);
    pctx.lineTo(x + 1, t.y + t.h - 1);
    pctx.closePath();
    pctx.fill();

    // Sunlit left boughs
    pctx.fillStyle = '#3c7d63';
    pctx.beginPath();
    pctx.moveTo(16, t.y);
    pctx.lineTo(16, t.y + t.h - 2);
    pctx.lineTo(x + 3, t.y + t.h - 2);
    pctx.closePath();
    pctx.fill();
  }

  // Detailed 36x26 Harbor Sailboat
  const boat = createCanvas(36, 26);
  const bctx = boat.getContext('2d')!;
  // Mast & Sail
  bctx.fillStyle = '#0d1522';
  bctx.fillRect(16, 1, 3, 16);
  bctx.fillStyle = '#f4ead5';
  bctx.beginPath();
  bctx.moveTo(18, 2);
  bctx.lineTo(29, 13);
  bctx.lineTo(18, 13);
  bctx.closePath();
  bctx.fill();
  bctx.fillStyle = '#d9ccb2';
  bctx.fillRect(18, 11, 10, 2);
  // Hull
  bctx.fillStyle = '#0d1522';
  bctx.fillRect(3, 15, 30, 8);
  bctx.fillRect(6, 22, 24, 3);
  bctx.fillStyle = '#8f5b3c';
  bctx.fillRect(4, 16, 28, 6);
  bctx.fillStyle = '#ab714d';
  bctx.fillRect(5, 16, 26, 2);
  bctx.fillStyle = '#633c25';
  bctx.fillRect(7, 21, 22, 2);

  // Detailed 22x22 Wooden Cargo Crate
  const crate = createCanvas(22, 22);
  const cctx = crate.getContext('2d')!;
  cctx.fillStyle = '#0d1522';
  cctx.fillRect(2, 3, 18, 18);
  cctx.fillStyle = '#8f5e3d';
  cctx.fillRect(3, 4, 16, 16);
  cctx.fillStyle = '#a8724c';
  cctx.fillRect(4, 5, 14, 2);
  cctx.fillStyle = '#633e25';
  cctx.fillRect(6, 7, 10, 10);
  cctx.fillStyle = '#8f5e3d';
  cctx.fillRect(7, 8, 8, 8);
  cctx.fillStyle = '#52321e';
  cctx.fillRect(7, 11, 8, 2);

  // Brass Sundial Monument (24x26)
  const sundial = createCanvas(24, 26);
  const sd = sundial.getContext('2d')!;
  sd.fillStyle = '#0d1522';
  sd.fillRect(5, 16, 14, 9);
  sd.fillStyle = '#6a7a91';
  sd.fillRect(6, 17, 12, 7);
  sd.fillStyle = '#8a9cb5';
  sd.fillRect(7, 18, 10, 2);
  sd.fillStyle = '#0d1522';
  sd.beginPath();
  sd.arc(12, 10, 8, 0, Math.PI * 2);
  sd.fill();
  sd.fillStyle = '#d49a3a';
  sd.beginPath();
  sd.arc(12, 10, 6.5, 0, Math.PI * 2);
  sd.fill();
  sd.fillStyle = '#fff0b3';
  sd.fillRect(11, 5, 2, 6);
  sd.fillRect(11, 9, 5, 2);

  // Brick Bakery Oven (28x28)
  const oven = createCanvas(28, 28);
  const ov = oven.getContext('2d')!;
  ov.fillStyle = '#0d1522';
  ov.fillRect(10, 2, 8, 8);
  ov.fillRect(4, 8, 20, 18);
  ov.fillStyle = '#b8503c';
  ov.fillRect(11, 3, 6, 6);
  ov.fillRect(5, 9, 18, 16);
  ov.fillStyle = '#d4664e';
  ov.fillRect(6, 10, 16, 3);
  ov.fillStyle = '#0d1522';
  ov.fillRect(8, 14, 12, 9);
  ov.fillStyle = '#e86f38';
  ov.fillRect(9, 15, 10, 7);
  ov.fillStyle = '#f5b841';
  ov.fillRect(10, 16, 8, 5);
  ov.fillStyle = '#fff4c2';
  ov.fillRect(12, 17, 4, 3);

  // Brass Telescope (24x24)
  const telescope = createCanvas(24, 24);
  const tc = telescope.getContext('2d')!;
  tc.fillStyle = '#0d1522';
  tc.fillRect(10, 12, 4, 10);
  tc.fillRect(6, 18, 12, 4);
  tc.fillStyle = '#705038';
  tc.fillRect(11, 13, 2, 8);
  tc.fillRect(7, 19, 10, 2);
  tc.strokeStyle = '#0d1522';
  tc.lineWidth = 7;
  tc.beginPath();
  tc.moveTo(5, 13);
  tc.lineTo(19, 5);
  tc.stroke();
  tc.strokeStyle = '#e6a83a';
  tc.lineWidth = 4;
  tc.beginPath();
  tc.moveTo(5, 13);
  tc.lineTo(19, 5);
  tc.stroke();
  tc.fillStyle = '#9be7e5';
  tc.fillRect(18, 3, 3, 3);

  // Harbor Signpost (24x26)
  const signpost = createCanvas(24, 26);
  const sp = signpost.getContext('2d')!;
  sp.fillStyle = '#0d1522';
  sp.fillRect(10, 12, 4, 13);
  sp.fillRect(2, 3, 20, 10);
  sp.fillStyle = '#855537';
  sp.fillRect(11, 13, 2, 11);
  sp.fillRect(3, 4, 18, 8);
  sp.fillStyle = '#f4ead5';
  sp.fillRect(5, 6, 14, 2);
  sp.fillRect(5, 9, 10, 2);

  // Bellsmith Anvil & Glowing Coal Brazier (26x24)
  const anvil = createCanvas(26, 24);
  const av = anvil.getContext('2d')!;
  av.fillStyle = '#0d1522';
  av.fillRect(3, 8, 20, 6);
  av.fillRect(7, 14, 12, 8);
  av.fillStyle = '#536073';
  av.fillRect(4, 9, 18, 4);
  av.fillStyle = '#7c8da6';
  av.fillRect(5, 9, 16, 2);
  av.fillStyle = '#3b4554';
  av.fillRect(8, 14, 10, 7);
  // Hot glowing brass ingot resting on anvil
  av.fillStyle = '#f08c3a';
  av.fillRect(9, 6, 8, 3);
  av.fillStyle = '#fff0b3';
  av.fillRect(11, 6, 4, 2);

  // Botanical Planter Bed (26x22)
  const greenhousePlanter = createCanvas(26, 22);
  const gp = greenhousePlanter.getContext('2d')!;
  gp.fillStyle = '#0d1522';
  gp.fillRect(2, 8, 22, 12);
  gp.fillStyle = '#7d5438';
  gp.fillRect(3, 9, 20, 10);
  gp.fillStyle = '#3c2b1f';
  gp.fillRect(5, 10, 16, 6);
  gp.fillStyle = '#52c47c';
  gp.fillRect(6, 6, 5, 6);
  gp.fillRect(14, 5, 6, 7);
  gp.fillStyle = '#a6f2c0';
  gp.fillRect(7, 5, 3, 2);
  gp.fillRect(16, 4, 3, 2);

  // Bard's Brass Wind-Chime Harp Stand (24x28)
  const harpStand = createCanvas(24, 28);
  const hs = harpStand.getContext('2d')!;
  hs.fillStyle = '#0d1522';
  hs.fillRect(5, 3, 14, 22);
  hs.fillStyle = '#d49a3a';
  hs.fillRect(6, 4, 12, 2);
  hs.fillRect(6, 4, 2, 20);
  hs.fillRect(16, 4, 2, 20);
  hs.fillStyle = '#f799be';
  hs.fillRect(9, 6, 1, 14);
  hs.fillRect(12, 6, 1, 16);
  hs.fillRect(14, 6, 1, 13);

  // Cartographer's Reef Chart Table (28x24)
  const chartTable = createCanvas(28, 24);
  const ct = chartTable.getContext('2d')!;
  ct.fillStyle = '#0d1522';
  ct.fillRect(2, 5, 24, 16);
  ct.fillStyle = '#784f34';
  ct.fillRect(3, 6, 22, 14);
  ct.fillStyle = '#ebe0c7';
  ct.fillRect(5, 7, 18, 10);
  ct.fillStyle = '#4ea8de';
  ct.fillRect(7, 9, 8, 6);
  ct.fillStyle = '#c44b3b';
  ct.fillRect(17, 11, 3, 3);

  // Central Sundial Plaza Fountain (36x32)
  const fountain = createCanvas(36, 32);
  const ft = fountain.getContext('2d')!;
  ft.fillStyle = '#0d1522';
  ft.beginPath();
  ft.ellipse(18, 18, 16, 11, 0, 0, Math.PI * 2);
  ft.fill();
  ft.fillStyle = '#6c7d96';
  ft.beginPath();
  ft.ellipse(18, 18, 14, 9.5, 0, 0, Math.PI * 2);
  ft.fill();
  ft.fillStyle = '#337ca3';
  ft.beginPath();
  ft.ellipse(18, 17, 11, 7, 0, 0, Math.PI * 2);
  ft.fill();
  ft.fillStyle = '#7ad4e8';
  ft.beginPath();
  ft.ellipse(18, 16, 7, 4, 0, 0, Math.PI * 2);
  ft.fill();
  // Brass sun spire in center
  ft.fillStyle = '#0d1522';
  ft.fillRect(15, 5, 6, 12);
  ft.fillStyle = '#d49a3a';
  ft.fillRect(16, 6, 4, 10);
  ft.fillStyle = '#fff0b3';
  ft.fillRect(17, 4, 2, 4);

  // Towering High-Detail Great Lighthouse (72x112)
  const lighthouse = createCanvas(72, 112);
  const lctx = lighthouse.getContext('2d')!;
  // Broad stone plinth foundation
  lctx.fillStyle = '#0b1220';
  lctx.fillRect(8, 84, 56, 26);
  lctx.fillStyle = '#4d5d75';
  lctx.fillRect(10, 86, 52, 22);
  lctx.fillStyle = '#6d809e';
  lctx.fillRect(12, 88, 48, 5);
  // Arched heavy oak doorway with brass knocker
  lctx.fillStyle = '#1c120d';
  lctx.fillRect(29, 89, 14, 19);
  lctx.fillStyle = '#7d4d31';
  lctx.fillRect(31, 91, 10, 17);
  lctx.fillStyle = '#f5b041';
  lctx.fillRect(38, 99, 2, 2);

  // Tapered crimson & ivory masonry bands with left-side highlights
  const bands = [
    { y: 72, w: 44, c: '#ede3ce', hi: '#fff9eb', sh: '#cfc2a7' },
    { y: 60, w: 40, c: '#bf4436', hi: '#e0604f', sh: '#8c2c22' },
    { y: 48, w: 36, c: '#ede3ce', hi: '#fff9eb', sh: '#cfc2a7' },
    { y: 36, w: 32, c: '#bf4436', hi: '#e0604f', sh: '#8c2c22' },
  ];
  for (const b of bands) {
    const x = Math.floor((72 - b.w) / 2);
    lctx.fillStyle = '#0b1220';
    lctx.fillRect(x - 2, b.y - 1, b.w + 4, 14);
    lctx.fillStyle = b.c;
    lctx.fillRect(x, b.y, b.w, 12);
    lctx.fillStyle = b.hi;
    lctx.fillRect(x + 2, b.y, 7, 12);
    lctx.fillStyle = b.sh;
    lctx.fillRect(x + b.w - 7, b.y, 7, 12);
  }
  // Tower arched windows
  for (const wy of [49, 73]) {
    lctx.fillStyle = '#0d1522';
    lctx.fillRect(32, wy + 2, 8, 8);
    lctx.fillStyle = '#f5b841';
    lctx.fillRect(33, wy + 3, 6, 6);
  }

  // Iron observation gallery deck & railings
  lctx.fillStyle = '#0b1220';
  lctx.fillRect(14, 29, 44, 8);
  lctx.fillStyle = '#3b4c66';
  lctx.fillRect(16, 31, 40, 4);
  lctx.fillStyle = '#d4a65a';
  for (let rx = 18; rx <= 52; rx += 6) {
    lctx.fillRect(rx, 27, 2, 5);
  }
  lctx.fillRect(16, 26, 40, 2);

  // Glass prism lantern chamber
  lctx.fillStyle = '#0b1220';
  lctx.fillRect(22, 11, 28, 17);
  lctx.fillStyle = '#2d4561';
  lctx.fillRect(24, 13, 24, 13);
  lctx.fillStyle = '#4c6d91';
  lctx.fillRect(26, 14, 5, 11);

  // Brass domed cupola & lightning finial
  lctx.fillStyle = '#0b1220';
  lctx.fillRect(20, 8, 32, 4);
  lctx.fillRect(25, 4, 22, 5);
  lctx.fillRect(33, 0, 6, 5);
  lctx.fillStyle = '#d49a3a';
  lctx.fillRect(22, 9, 28, 3);
  lctx.fillRect(27, 5, 18, 4);
  lctx.fillStyle = '#fff0b3';
  lctx.fillRect(35, 0, 2, 5);

  // Upgraded Sky-Chopper Helicopter (48x30) — Maritime Rescue Crimson & Gold Livery
  const helicopter = createCanvas(48, 30);
  const hc = helicopter.getContext('2d')!;
  // Landing skids
  hc.fillStyle = '#0b1220';
  hc.fillRect(10, 25, 24, 3);
  hc.fillRect(14, 20, 3, 6);
  hc.fillRect(27, 20, 3, 6);
  hc.fillStyle = '#8fa4bf';
  hc.fillRect(11, 26, 22, 1);
  // Tail boom & vertical fin
  hc.fillStyle = '#0b1220';
  hc.fillRect(30, 13, 15, 5);
  hc.fillRect(41, 8, 5, 11);
  hc.fillStyle = '#c44536';
  hc.fillRect(31, 14, 13, 3);
  hc.fillStyle = '#f5c542';
  hc.fillRect(42, 9, 3, 9);
  hc.fillStyle = '#fff3c4';
  hc.fillRect(43, 10, 1, 3);
  // Main cabin body with bevel highlight
  hc.fillStyle = '#0b1220';
  hc.fillRect(6, 9, 27, 14);
  hc.fillStyle = '#d94f3d';
  hc.fillRect(8, 10, 23, 12);
  hc.fillStyle = '#f06c59';
  hc.fillRect(10, 10, 19, 3);
  // Gold rescue stripe
  hc.fillStyle = '#f5c542';
  hc.fillRect(8, 18, 23, 2);
  // Panoramic glass cockpit
  hc.fillStyle = '#3898cf';
  hc.fillRect(8, 11, 12, 6);
  hc.fillStyle = '#80dcff';
  hc.fillRect(9, 12, 8, 4);
  hc.fillStyle = '#e6fbff';
  hc.fillRect(10, 12, 4, 2);
  // Rotor mast & hub
  hc.fillStyle = '#0b1220';
  hc.fillRect(19, 4, 4, 6);
  hc.fillStyle = '#f5c542';
  hc.fillRect(20, 5, 2, 2);
  hc.fillStyle = '#dce6f2';
  hc.fillRect(4, 3, 36, 2);

  // Active Sailing Ferry Boat (40x30) — Brass-trimmed coastal cutter with lantern & cream sail
  const ferryBoat = createCanvas(40, 30);
  const fb = ferryBoat.getContext('2d')!;
  // Mast & fluttering gold pennant
  fb.fillStyle = '#0b1220';
  fb.fillRect(18, 2, 3, 17);
  fb.fillStyle = '#f5b041';
  fb.fillRect(21, 2, 6, 3);
  // Billowing main sail with warm shading
  fb.fillStyle = '#0b1220';
  fb.beginPath();
  fb.moveTo(20, 4);
  fb.lineTo(34, 15);
  fb.lineTo(20, 16);
  fb.closePath();
  fb.fill();
  fb.fillStyle = '#fff5df';
  fb.beginPath();
  fb.moveTo(21, 6);
  fb.lineTo(32, 14);
  fb.lineTo(21, 15);
  fb.closePath();
  fb.fill();
  fb.fillStyle = '#e6d3b3';
  fb.fillRect(21, 13, 10, 2);
  // Foresail jib
  fb.fillStyle = '#f7ecd4';
  fb.beginPath();
  fb.moveTo(17, 7);
  fb.lineTo(10, 15);
  fb.lineTo(17, 15);
  fb.closePath();
  fb.fill();
  // Pip silhouette & warm bow lantern
  fb.fillStyle = '#2d6491';
  fb.fillRect(13, 13, 4, 5);
  fb.fillStyle = '#f5cfa8';
  fb.fillRect(14, 11, 3, 2);
  fb.fillStyle = '#fff0b3';
  fb.fillRect(32, 15, 3, 3);
  // Sturdy oak & teal ferry hull
  fb.fillStyle = '#0b1220';
  fb.fillRect(4, 17, 32, 9);
  fb.fillRect(7, 25, 26, 3);
  fb.fillStyle = '#7d4d31';
  fb.fillRect(5, 18, 30, 7);
  fb.fillStyle = '#5bc0be';
  fb.fillRect(6, 20, 28, 2);
  fb.fillStyle = '#a86e48';
  fb.fillRect(6, 18, 28, 2);
  fb.fillStyle = '#52301d';
  fb.fillRect(8, 24, 24, 2);

  // Ferry Bell Mooring Post (24x28)
  const ferryPost = createCanvas(24, 28);
  const fp = ferryPost.getContext('2d')!;
  fp.fillStyle = '#0b1220';
  fp.fillRect(9, 4, 6, 22);
  fp.fillRect(5, 6, 14, 4);
  fp.fillStyle = '#7d5034';
  fp.fillRect(10, 5, 4, 20);
  fp.fillStyle = '#9c6844';
  fp.fillRect(6, 7, 12, 2);
  fp.fillStyle = '#0b1220';
  fp.fillRect(14, 10, 6, 6);
  fp.fillStyle = '#f5b841';
  fp.fillRect(15, 11, 4, 4);
  fp.fillStyle = '#fff3c4';
  fp.fillRect(16, 11, 2, 2);

  // Shipwreck Hull Ribs (44x30) for Sunken Driftwood Atoll
  const shipwreck = createCanvas(44, 30);
  const sw = shipwreck.getContext('2d')!;
  sw.fillStyle = '#0b1220';
  sw.fillRect(4, 14, 36, 13);
  sw.fillRect(10, 5, 4, 14);
  sw.fillStyle = '#63432c';
  sw.fillRect(6, 15, 32, 10);
  sw.fillStyle = '#855c3e';
  sw.fillRect(8, 16, 28, 3);
  // Broken hull ribs
  sw.fillStyle = '#472f1e';
  for (let rx = 10; rx <= 32; rx += 6) {
    sw.fillRect(rx, 11, 3, 12);
  }
  // Tattered pale sail draped over broken mast
  sw.fillStyle = '#d9ccb2';
  sw.fillRect(12, 6, 11, 8);
  sw.fillStyle = '#b8a88c';
  sw.fillRect(14, 10, 8, 4);

  // Wave-washed Ocean Sea-Rock Stack (28x24)
  const seaRock = createCanvas(28, 24);
  const sr = seaRock.getContext('2d')!;
  // White seafoam collar
  sr.fillStyle = 'rgba(195, 240, 255, 0.55)';
  sr.fillRect(2, 18, 24, 4);
  sr.fillStyle = '#0c1524';
  sr.fillRect(5, 6, 18, 14);
  sr.fillRect(9, 2, 10, 6);
  sr.fillStyle = '#3b4a63';
  sr.fillRect(6, 7, 16, 12);
  sr.fillRect(10, 3, 8, 5);
  sr.fillStyle = '#5d7191';
  sr.fillRect(7, 7, 7, 8);
  sr.fillRect(10, 3, 4, 4);
  sr.fillStyle = '#253042';
  sr.fillRect(16, 9, 5, 9);

  // Enemy Sprites (2 frames each for menacing animation!)
  const makeWraith = (f: number) => {
    const c = createCanvas(24, 24);
    const ctx = c.getContext('2d')!;
    const dy = f === 0 ? 0 : 1;
    // Outer shadow hood
    ctx.fillStyle = '#0a0714';
    ctx.fillRect(5, 2 + dy, 14, 17);
    ctx.fillRect(4, 6 + dy, 16, 12);
    // Violet-indigo cloak
    ctx.fillStyle = '#3d1c59';
    ctx.fillRect(6, 3 + dy, 12, 15);
    ctx.fillStyle = '#632c8c';
    ctx.fillRect(7, 4 + dy, 6, 10);
    // Tattered lower wisps
    ctx.fillStyle = '#28103d';
    ctx.fillRect(5, 18 + dy, 3, 4 - dy);
    ctx.fillRect(10, 18 + dy, 4, 5 - dy);
    ctx.fillRect(16, 18 + dy, 3, 4 - dy);
    // Abyssal face & glowing crimson eyes
    ctx.fillStyle = '#0d0614';
    ctx.fillRect(8, 7 + dy, 8, 6);
    ctx.fillStyle = '#ff3b5c';
    ctx.fillRect(9, 9 + dy, 2, 2);
    ctx.fillRect(13, 9 + dy, 2, 2);
    ctx.fillStyle = '#ffd1da';
    ctx.fillRect(9, 9 + dy, 1, 1);
    ctx.fillRect(13, 9 + dy, 1, 1);
    return c;
  };

  const makeHuskCrab = (f: number) => {
    const c = createCanvas(24, 24);
    const ctx = c.getContext('2d')!;
    // Armored claws
    const clawY = f === 0 ? 6 : 5;
    ctx.fillStyle = '#0b101a';
    ctx.fillRect(1, clawY, 6, 7);
    ctx.fillRect(17, clawY, 6, 7);
    ctx.fillStyle = '#8f2934';
    ctx.fillRect(2, clawY + 1, 4, 5);
    ctx.fillRect(18, clawY + 1, 4, 5);
    ctx.fillStyle = '#d44c59';
    ctx.fillRect(2, clawY + 1, 3, 2);
    ctx.fillRect(19, clawY + 1, 3, 2);
    // Legs
    ctx.fillStyle = '#0b101a';
    const legShift = f === 0 ? 0 : 1;
    ctx.fillRect(3, 15 + legShift, 4, 5);
    ctx.fillRect(17, 15 + (1 - legShift), 4, 5);
    ctx.fillRect(7, 17, 3, 4);
    ctx.fillRect(14, 17, 3, 4);
    // Heavy iron-obsidian carapace
    ctx.fillStyle = '#0b101a';
    ctx.fillRect(4, 7, 16, 12);
    ctx.fillStyle = '#2a374f';
    ctx.fillRect(5, 8, 14, 10);
    ctx.fillStyle = '#475c80';
    ctx.fillRect(6, 9, 12, 4);
    ctx.fillStyle = '#6c87b0';
    ctx.fillRect(8, 9, 6, 2);
    // Glowing amber predator eyes
    ctx.fillStyle = '#ff9800';
    ctx.fillRect(8, 14, 2, 2);
    ctx.fillRect(14, 14, 2, 2);
    return c;
  };

  const makeDreadCorsair = (f: number) => {
    const c = createCanvas(32, 32);
    const ctx = c.getContext('2d')!;
    const bob = f === 0 ? 0 : 1;
    // Heavy boots
    ctx.fillStyle = '#0a0b12';
    ctx.fillRect(9, 25, 5, 6);
    ctx.fillRect(18, 25, 5, 6);
    // Armored dark crimson admiral coat
    ctx.fillStyle = '#0a0b12';
    ctx.fillRect(6, 12 + bob, 20, 15);
    ctx.fillStyle = '#4a1420';
    ctx.fillRect(7, 13 + bob, 18, 13);
    ctx.fillStyle = '#782234';
    ctx.fillRect(8, 13 + bob, 7, 12);
    // Brass shoulder pauldrons & chest buckle
    ctx.fillStyle = '#f5b041';
    ctx.fillRect(5, 12 + bob, 5, 4);
    ctx.fillRect(22, 12 + bob, 5, 4);
    ctx.fillRect(14, 18 + bob, 4, 4);
    // Spectral skull face + crimson eyes
    ctx.fillStyle = '#0a0b12';
    ctx.fillRect(10, 6 + bob, 12, 8);
    ctx.fillStyle = '#1f1526';
    ctx.fillRect(11, 7 + bob, 10, 6);
    ctx.fillStyle = '#ff2a4b';
    ctx.fillRect(12, 9 + bob, 3, 2);
    ctx.fillRect(17, 9 + bob, 3, 2);
    // Wide Dread Tricorn Hat with gold skull crest
    ctx.fillStyle = '#0a0b12';
    ctx.fillRect(4, 2 + bob, 24, 6);
    ctx.fillRect(8, 0 + bob, 16, 4);
    ctx.fillStyle = '#241c30';
    ctx.fillRect(6, 3 + bob, 20, 4);
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(14, 3 + bob, 4, 3);
    // Gleaming cursed broadsword held at side
    ctx.fillStyle = '#0a0b12';
    ctx.fillRect(26, 7 + bob, 4, 16);
    ctx.fillStyle = '#dce8f7';
    ctx.fillRect(27, 8 + bob, 2, 12);
    ctx.fillStyle = '#ff3b5c';
    ctx.fillRect(25, 19 + bob, 6, 2);
    return c;
  };

  const enemies: Record<EnemyKind, HTMLCanvasElement[]> = {
    wraith: [makeWraith(0), makeWraith(1)],
    husk_crab: [makeHuskCrab(0), makeHuskCrab(1)],
    dread_corsair: [makeDreadCorsair(0), makeDreadCorsair(1)],
  };

  return {
    tiles,
    characters,
    enemies,
    shell,
    questItems,
    lanternUnlit: makeLantern(false),
    lanternLit: makeLantern(true),
    pine,
    boat,
    crate,
    sundial,
    oven,
    telescope,
    signpost,
    lighthouse,
    anvil,
    greenhousePlanter,
    harpStand,
    chartTable,
    fountain,
    helicopter,
    ferryBoat,
    ferryPost,
    shipwreck,
    seaRock,
  };
}
