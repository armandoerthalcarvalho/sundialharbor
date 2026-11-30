// Pure deterministic rule & simulation engines for all 8 Sundial Harbor mini-games.
// Completely decoupled from React/Canvas so unit tests verify every win/loss/edge case.

// ============================================================================
// MINI-GAME 1: TIDE-LINE FISHING (Capt. Barnaby -> Tide Sunshard)
// ============================================================================

export const FISHING_TARGET_CATCHES = 3;

export interface FishingState {
  phase: 'waiting' | 'bite' | 'reeling' | 'caught_pause' | 'won' | 'lost';
  catches: number;
  misses: number;
  maxMisses: number;
  waitTimer: number;
  biteTimer: number;
  fishPos: number;
  fishVel: number;
  fishTarget: number;
  fishAiTimer: number;
  barPos: number;
  barVel: number;
  barHeight: number;
  catchProgress: number;
  tensionDanger: number;
  pauseTimer: number;
  score: number;
  perfectCatch: boolean;
}

export function createFishingState(hasCharm: boolean, rng = Math.random): FishingState {
  return {
    phase: 'waiting',
    catches: 0,
    misses: 0,
    maxMisses: hasCharm ? 4 : 3,
    waitTimer: 1.0 + rng() * 1.1,
    biteTimer: 0,
    fishPos: 0.5,
    fishVel: 0,
    fishTarget: 0.5,
    fishAiTimer: 0.5,
    barPos: 0.5,
    barVel: 0,
    barHeight: hasCharm ? 0.34 : 0.27,
    catchProgress: 0.25,
    tensionDanger: 0,
    pauseTimer: 0,
    score: 0,
    perfectCatch: true,
  };
}

export function triggerFishingHook(
  state: FishingState,
  rng = Math.random
): {
  next: FishingState;
  event: 'hooked' | 'early_miss' | 'none';
} {
  if (state.phase === 'bite') {
    return {
      event: 'hooked',
      next: {
        ...state,
        phase: 'reeling',
        fishPos: 0.45 + rng() * 0.2,
        fishVel: 0,
        fishTarget: 0.3 + rng() * 0.4,
        fishAiTimer: 0.4,
        barPos: 0.5,
        barVel: 0,
        catchProgress: 0.28,
        tensionDanger: 0,
        perfectCatch: true,
      },
    };
  }
  if (state.phase === 'waiting') {
    const misses = state.misses + 1;
    return {
      event: 'early_miss',
      next: {
        ...state,
        misses,
        phase: misses >= state.maxMisses ? 'lost' : 'waiting',
        waitTimer: 1.1 + rng() * 1.0,
      },
    };
  }
  return { next: state, event: 'none' };
}

export function stepFishingState(
  state: FishingState,
  dt: number,
  holdingReel: boolean,
  rng = Math.random
): {
  next: FishingState;
  event: 'bite_start' | 'bite_missed' | 'fish_caught' | 'line_snapped' | 'won' | 'lost' | 'none';
} {
  if (state.phase === 'won' || state.phase === 'lost') {
    return { next: state, event: 'none' };
  }

  const next = { ...state };

  if (next.phase === 'waiting') {
    next.waitTimer -= dt;
    if (next.waitTimer <= 0) {
      next.phase = 'bite';
      next.biteTimer = 1.6;
      return { next, event: 'bite_start' };
    }
    return { next, event: 'none' };
  }

  if (next.phase === 'bite') {
    next.biteTimer -= dt;
    if (next.biteTimer <= 0) {
      next.misses += 1;
      if (next.misses >= next.maxMisses) {
        next.phase = 'lost';
        return { next, event: 'lost' };
      }
      next.phase = 'waiting';
      next.waitTimer = 1.0 + rng() * 0.9;
      return { next, event: 'bite_missed' };
    }
    return { next, event: 'none' };
  }

  if (next.phase === 'caught_pause') {
    next.pauseTimer -= dt;
    if (next.pauseTimer <= 0) {
      if (next.catches >= FISHING_TARGET_CATCHES) {
        next.phase = 'won';
        return { next, event: 'won' };
      }
      next.phase = 'waiting';
      next.waitTimer = 0.9 + rng() * 0.9;
    }
    return { next, event: 'none' };
  }

  const speedScale = 1 + next.catches * 0.22;
  next.fishAiTimer -= dt;
  if (next.fishAiTimer <= 0) {
    next.fishTarget = 0.14 + rng() * 0.72;
    next.fishAiTimer = Math.max(0.35, 0.95 - next.catches * 0.15) + rng() * 0.45;
  }

  const fishForce = (next.fishTarget - next.fishPos) * 3.4 * speedScale;
  next.fishVel = (next.fishVel + fishForce * dt) * Math.pow(0.22, dt);
  next.fishPos = Math.max(0.08, Math.min(0.92, next.fishPos + next.fishVel * dt));

  const gravity = -1.65;
  const lift = 3.55;
  next.barVel += (holdingReel ? lift + gravity : gravity) * dt;
  next.barVel = Math.max(-1.45, Math.min(1.45, next.barVel));
  next.barPos += next.barVel * dt;

  const halfBar = next.barHeight / 2;
  if (next.barPos < halfBar) {
    next.barPos = halfBar;
    next.barVel = Math.max(0, next.barVel * -0.2);
  } else if (next.barPos > 1 - halfBar) {
    next.barPos = 1 - halfBar;
    next.barVel = Math.min(0, next.barVel * -0.2);
  }

  const inside = Math.abs(next.fishPos - next.barPos) <= halfBar + 0.03;
  if (inside) {
    next.catchProgress = Math.min(1, next.catchProgress + 0.34 * dt);
    next.tensionDanger = Math.max(0, next.tensionDanger - 0.3 * dt);
  } else {
    next.perfectCatch = false;
    next.catchProgress = Math.max(0, next.catchProgress - 0.14 * dt);
    next.tensionDanger = Math.min(1, next.tensionDanger + 0.28 * dt);
  }

  if (next.catchProgress >= 1) {
    next.catches += 1;
    next.score += 120 + (next.perfectCatch ? 60 : 0) + next.catches * 30;
    next.phase = 'caught_pause';
    next.pauseTimer = 0.75;
    return { next, event: 'fish_caught' };
  }

  if (next.tensionDanger >= 1) {
    next.misses += 1;
    if (next.misses >= next.maxMisses) {
      next.phase = 'lost';
      return { next, event: 'lost' };
    }
    next.phase = 'waiting';
    next.waitTimer = 1.1;
    return { next, event: 'line_snapped' };
  }

  return { next, event: 'none' };
}

// ============================================================================
// MINI-GAME 2: SUNDIAL GEAR ALIGNMENT (Mira -> Brass Sunshard)
// ============================================================================

export interface GearRing {
  angle: number;
  speed: number;
  targetAngle: number;
  tolerance: number;
  locked: boolean;
}

export interface ClockworkState {
  rings: GearRing[];
  activeRing: number;
  attemptsLeft: number;
  maxAttempts: number;
  score: number;
  status: 'playing' | 'won' | 'lost';
  lastFeedback: 'none' | 'perfect' | 'good' | 'miss';
}

export function normalizeAngle(a: number): number {
  const tau = Math.PI * 2;
  return ((a % tau) + tau) % tau;
}

export function angularDistance(a: number, b: number): number {
  const diff = Math.abs(normalizeAngle(a) - normalizeAngle(b));
  return Math.min(diff, Math.PI * 2 - diff);
}

export function createClockworkState(hasCharm: boolean, rng = Math.random): ClockworkState {
  const tolBoost = hasCharm ? 0.1 : 0;
  return {
    rings: [
      {
        angle: rng() * Math.PI * 2,
        speed: 1.75,
        targetAngle: Math.PI * 1.5,
        tolerance: 0.36 + tolBoost,
        locked: false,
      },
      {
        angle: rng() * Math.PI * 2,
        speed: -2.35,
        targetAngle: Math.PI * 0.25,
        tolerance: 0.3 + tolBoost,
        locked: false,
      },
      {
        angle: rng() * Math.PI * 2,
        speed: 2.95,
        targetAngle: Math.PI * 0.9,
        tolerance: 0.25 + tolBoost,
        locked: false,
      },
    ],
    activeRing: 0,
    attemptsLeft: hasCharm ? 6 : 5,
    maxAttempts: hasCharm ? 6 : 5,
    score: 0,
    status: 'playing',
    lastFeedback: 'none',
  };
}

export function stepClockworkState(state: ClockworkState, dt: number): ClockworkState {
  if (state.status !== 'playing') return state;
  return {
    ...state,
    rings: state.rings.map((ring, idx) =>
      ring.locked || idx < state.activeRing
        ? ring
        : { ...ring, angle: normalizeAngle(ring.angle + ring.speed * dt) }
    ),
  };
}

export function attemptGearLock(state: ClockworkState): {
  next: ClockworkState;
  result: 'perfect' | 'good' | 'miss' | 'won' | 'lost';
} {
  if (state.status !== 'playing') {
    return { next: state, result: state.status === 'won' ? 'won' : 'lost' };
  }

  const ring = state.rings[state.activeRing];
  const dist = angularDistance(ring.angle, ring.targetAngle);

  if (dist <= ring.tolerance) {
    const isPerfect = dist <= ring.tolerance * 0.45;
    const points = (isPerfect ? 180 : 120) + state.activeRing * 45;
    const updatedRings = state.rings.map((r, i) =>
      i === state.activeRing ? { ...r, angle: r.targetAngle, locked: true } : r
    );
    const nextRingIdx = state.activeRing + 1;
    const won = nextRingIdx >= updatedRings.length;
    const bonus = won ? state.attemptsLeft * 35 : 0;

    return {
      result: won ? 'won' : isPerfect ? 'perfect' : 'good',
      next: {
        ...state,
        rings: updatedRings,
        activeRing: nextRingIdx,
        score: state.score + points + bonus,
        status: won ? 'won' : 'playing',
        lastFeedback: isPerfect ? 'perfect' : 'good',
      },
    };
  }

  const attemptsLeft = state.attemptsLeft - 1;
  const lost = attemptsLeft <= 0;
  return {
    result: lost ? 'lost' : 'miss',
    next: {
      ...state,
      attemptsLeft,
      status: lost ? 'lost' : 'playing',
      lastFeedback: 'miss',
    },
  };
}

// ============================================================================
// MINI-GAME 3: STARLIGHT HEARTH-MATCH (Chef Taro -> Hearth Sunshard)
// ============================================================================

export type IngredientId = 0 | 1 | 2 | 3;

export const BAKERY_INGREDIENTS: {
  id: IngredientId;
  name: string;
  key: string;
  color: string;
  accent: string;
}[] = [
  { id: 0, name: 'Honey Kelp', key: '1', color: '#f5b041', accent: '#fde08d' },
  { id: 1, name: 'Ember Plum', key: '2', color: '#e86f51', accent: '#ffb4a2' },
  { id: 2, name: 'Salt Mint', key: '3', color: '#5bc0be', accent: '#a8e6e4' },
  { id: 3, name: 'Moon Flour', key: '4', color: '#b794f4', accent: '#e5d9ff' },
];

export const BAKERY_TOTAL_ROUNDS = 3;

export interface BakeryState {
  round: number;
  sequence: IngredientId[];
  inputIndex: number;
  phase: 'showing' | 'input' | 'round_clear' | 'won' | 'lost';
  mistakesLeft: number;
  score: number;
}

export function generateBakerySequence(length: number, rng = Math.random): IngredientId[] {
  const seq: IngredientId[] = [];
  for (let i = 0; i < length; i++) {
    seq.push(Math.floor(rng() * 4) as IngredientId);
  }
  return seq;
}

export function createBakeryState(hasCharm: boolean, rng = Math.random): BakeryState {
  return {
    round: 1,
    sequence: generateBakerySequence(3, rng),
    inputIndex: 0,
    phase: 'showing',
    mistakesLeft: hasCharm ? 3 : 2,
    score: 0,
  };
}

export function submitBakeryIngredient(
  state: BakeryState,
  ingredient: IngredientId
): {
  next: BakeryState;
  outcome: 'correct_step' | 'round_complete' | 'won' | 'mistake' | 'lost' | 'ignored';
} {
  if (state.phase !== 'input') {
    return { next: state, outcome: 'ignored' };
  }

  const expected = state.sequence[state.inputIndex];
  if (ingredient === expected) {
    const nextIdx = state.inputIndex + 1;
    if (nextIdx >= state.sequence.length) {
      const roundPoints = state.round * 110 + state.mistakesLeft * 25;
      if (state.round >= BAKERY_TOTAL_ROUNDS) {
        return {
          outcome: 'won',
          next: { ...state, inputIndex: nextIdx, score: state.score + roundPoints, phase: 'won' },
        };
      }
      return {
        outcome: 'round_complete',
        next: {
          ...state,
          inputIndex: nextIdx,
          score: state.score + roundPoints,
          phase: 'round_clear',
        },
      };
    }
    return {
      outcome: 'correct_step',
      next: { ...state, inputIndex: nextIdx, score: state.score + 25 },
    };
  }

  const mistakesLeft = state.mistakesLeft - 1;
  if (mistakesLeft <= 0) {
    return {
      outcome: 'lost',
      next: { ...state, mistakesLeft: 0, phase: 'lost' },
    };
  }

  return {
    outcome: 'mistake',
    next: { ...state, mistakesLeft, inputIndex: 0, phase: 'showing' },
  };
}

export function advanceBakeryRound(state: BakeryState, rng = Math.random): BakeryState {
  const nextRound = state.round + 1;
  return {
    ...state,
    round: nextRound,
    sequence: generateBakerySequence(2 + nextRound, rng),
    inputIndex: 0,
    phase: 'showing',
  };
}

// ============================================================================
// MINI-GAME 4: METEOR DRIFT CATCHER (Nyx -> Star Sunshard)
// ============================================================================

export const METEOR_TARGET_STARS = 12;
export const METEOR_ARENA_W = 320;
export const METEOR_ARENA_H = 220;

export interface FallingOrb {
  id: number;
  kind: 'star' | 'wisp';
  x: number;
  y: number;
  vy: number;
  vx: number;
  radius: number;
}

export interface MeteorState {
  playerX: number;
  playerW: number;
  hearts: number;
  maxHearts: number;
  starsCaught: number;
  combo: number;
  score: number;
  orbs: FallingOrb[];
  nextOrbId: number;
  spawnTimer: number;
  elapsed: number;
  invulnTimer: number;
  status: 'playing' | 'won' | 'lost';
}

export function createMeteorState(hasCharm: boolean): MeteorState {
  return {
    playerX: METEOR_ARENA_W / 2,
    playerW: hasCharm ? 44 : 38,
    hearts: hasCharm ? 4 : 3,
    maxHearts: hasCharm ? 4 : 3,
    starsCaught: 0,
    combo: 0,
    score: 0,
    orbs: [],
    nextOrbId: 1,
    spawnTimer: 0.45,
    elapsed: 0,
    invulnTimer: 0,
    status: 'playing',
  };
}

export function stepMeteorState(
  state: MeteorState,
  dt: number,
  moveDir: number,
  rng = Math.random
): { next: MeteorState; events: ('star' | 'hit' | 'won' | 'lost')[] } {
  if (state.status !== 'playing') return { next: state, events: [] };

  const events: ('star' | 'hit' | 'won' | 'lost')[] = [];
  const next: MeteorState = {
    ...state,
    orbs: state.orbs.map((o) => ({ ...o })),
  };

  next.elapsed += dt;
  next.invulnTimer = Math.max(0, next.invulnTimer - dt);

  const playerSpeed = 195;
  const halfW = next.playerW / 2;
  next.playerX = Math.max(
    halfW + 6,
    Math.min(METEOR_ARENA_W - halfW - 6, next.playerX + moveDir * playerSpeed * dt)
  );

  const ramp = Math.min(1, next.elapsed / 25);
  next.spawnTimer -= dt;
  if (next.spawnTimer <= 0) {
    const wispChance = 0.24 + ramp * 0.22;
    const isWisp = rng() < wispChance;
    next.orbs.push({
      id: next.nextOrbId++,
      kind: isWisp ? 'wisp' : 'star',
      x: 18 + rng() * (METEOR_ARENA_W - 36),
      y: -10,
      vy: (isWisp ? 82 : 76) + ramp * 48 + rng() * 24,
      vx: (rng() - 0.5) * (isWisp ? 26 : 16),
      radius: isWisp ? 8 : 7,
    });
    next.spawnTimer = Math.max(0.32, 0.72 - ramp * 0.28);
  }

  const catchY = METEOR_ARENA_H - 22;
  const surviving: FallingOrb[] = [];

  for (const orb of next.orbs) {
    orb.y += orb.vy * dt;
    orb.x += orb.vx * dt;
    if (orb.x < 12 || orb.x > METEOR_ARENA_W - 12) {
      orb.vx *= -1;
      orb.x = Math.max(12, Math.min(METEOR_ARENA_W - 12, orb.x));
    }

    const hitX = Math.abs(orb.x - next.playerX) <= halfW + orb.radius * 0.7;
    const hitY = Math.abs(orb.y - catchY) <= 12 + orb.radius * 0.6;

    if (hitX && hitY) {
      if (orb.kind === 'star') {
        next.starsCaught += 1;
        next.combo += 1;
        next.score += 35 + Math.min(5, next.combo) * 10;
        events.push('star');
        if (next.starsCaught >= METEOR_TARGET_STARS) {
          next.score += next.hearts * 40;
          next.status = 'won';
          events.push('won');
        }
      } else if (next.invulnTimer <= 0) {
        next.hearts = Math.max(0, next.hearts - 1);
        next.combo = 0;
        next.invulnTimer = 0.85;
        events.push('hit');
        if (next.hearts <= 0) {
          next.status = 'lost';
          events.push('lost');
        }
      }
      continue;
    }

    if (orb.y < METEOR_ARENA_H + 16) {
      surviving.push(orb);
    } else if (orb.kind === 'star') {
      next.combo = 0;
    }
  }

  next.orbs = surviving;
  return { next, events };
}

// ============================================================================
// MINI-GAME 5: DEW-BLOOM TENDING (Flora -> Grove Sunshard)
// ============================================================================

export const GARDEN_TARGET_BLOOMS = 10;

export interface GardenPlot {
  kind: 'empty' | 'bloom' | 'briar';
  timer: number;
  maxTimer: number;
}

export interface GardenState {
  plots: GardenPlot[]; // 9 plots (3x3)
  tended: number;
  hearts: number;
  maxHearts: number;
  score: number;
  spawnTimer: number;
  status: 'playing' | 'won' | 'lost';
}

export function createGardenState(hasCharm: boolean): GardenState {
  return {
    plots: Array.from({ length: 9 }, () => ({ kind: 'empty', timer: 0, maxTimer: 2.2 })),
    tended: 0,
    hearts: hasCharm ? 4 : 3,
    maxHearts: hasCharm ? 4 : 3,
    score: 0,
    spawnTimer: 0.35,
    status: 'playing',
  };
}

export function stepGardenState(
  state: GardenState,
  dt: number,
  hasCharm: boolean,
  rng = Math.random
): { next: GardenState; event: 'wilted' | 'lost' | 'none' } {
  if (state.status !== 'playing') return { next: state, event: 'none' };

  let event: 'wilted' | 'lost' | 'none' = 'none';
  let hearts = state.hearts;
  const plots: GardenPlot[] = state.plots.map((p) => {
    if (p.kind === 'empty') return p;
    const rem = p.timer - dt;
    if (rem <= 0) {
      if (p.kind === 'bloom') {
        hearts = Math.max(0, hearts - 1);
        event = 'wilted';
      }
      return { kind: 'empty', timer: 0, maxTimer: p.maxTimer };
    }
    return { ...p, timer: rem };
  });

  if (hearts <= 0) {
    return { next: { ...state, plots, hearts: 0, status: 'lost' }, event: 'lost' };
  }

  let spawnTimer = state.spawnTimer - dt;
  if (spawnTimer <= 0) {
    const emptyIndices = plots
      .map((p, idx) => (p.kind === 'empty' ? idx : -1))
      .filter((i) => i >= 0);
    if (emptyIndices.length > 0) {
      const pick = emptyIndices[Math.floor(rng() * emptyIndices.length)];
      const isBriar = rng() < 0.25;
      const life = (isBriar ? 1.8 : hasCharm ? 2.6 : 2.15) - Math.min(0.45, state.tended * 0.04);
      plots[pick] = {
        kind: isBriar ? 'briar' : 'bloom',
        timer: life,
        maxTimer: life,
      };
    }
    spawnTimer = Math.max(0.55, 1.05 - state.tended * 0.04);
  }

  return {
    next: { ...state, plots, hearts, spawnTimer },
    event,
  };
}

export function tendGardenPlot(
  state: GardenState,
  index: number
): { next: GardenState; outcome: 'tended' | 'briar_hit' | 'won' | 'lost' | 'empty' } {
  if (state.status !== 'playing' || index < 0 || index >= 9) {
    return { next: state, outcome: 'empty' };
  }
  const plot = state.plots[index];
  if (plot.kind === 'empty') return { next: state, outcome: 'empty' };

  const plots = state.plots.map((p, i) =>
    i === index ? { kind: 'empty' as const, timer: 0, maxTimer: p.maxTimer } : p
  );

  if (plot.kind === 'bloom') {
    const tended = state.tended + 1;
    const speedBonus = Math.round((plot.timer / plot.maxTimer) * 40);
    const won = tended >= GARDEN_TARGET_BLOOMS;
    return {
      outcome: won ? 'won' : 'tended',
      next: {
        ...state,
        plots,
        tended,
        score: state.score + 45 + speedBonus + (won ? state.hearts * 40 : 0),
        status: won ? 'won' : 'playing',
      },
    };
  }

  const hearts = Math.max(0, state.hearts - 1);
  const lost = hearts <= 0;
  return {
    outcome: lost ? 'lost' : 'briar_hit',
    next: {
      ...state,
      plots,
      hearts,
      status: lost ? 'lost' : 'playing',
    },
  };
}

// ============================================================================
// MINI-GAME 6: ANVIL BELL TEMPERING (Kael -> Forge Sunshard)
// ============================================================================

export const FORGE_TARGET_STRIKES = 5;

export interface ForgeState {
  cursor: number; // 0..1
  dir: 1 | -1;
  speed: number; // units/sec
  sweetCenter: number;
  sweetHalfWidth: number;
  strikes: number;
  missesLeft: number;
  maxMisses: number;
  score: number;
  status: 'playing' | 'won' | 'lost';
  lastFeedback: 'none' | 'perfect' | 'good' | 'miss';
}

export function createForgeState(hasCharm: boolean, rng = Math.random): ForgeState {
  return {
    cursor: 0.1,
    dir: 1,
    speed: 0.95,
    sweetCenter: 0.35 + rng() * 0.3,
    sweetHalfWidth: hasCharm ? 0.135 : 0.105,
    strikes: 0,
    missesLeft: hasCharm ? 5 : 4,
    maxMisses: hasCharm ? 5 : 4,
    score: 0,
    status: 'playing',
    lastFeedback: 'none',
  };
}

export function stepForgeState(state: ForgeState, dt: number): ForgeState {
  if (state.status !== 'playing') return state;
  let cursor = state.cursor + state.dir * state.speed * dt;
  let dir = state.dir;
  if (cursor >= 1) {
    cursor = 1 - (cursor - 1);
    dir = -1;
  } else if (cursor <= 0) {
    cursor = -cursor;
    dir = 1;
  }
  return { ...state, cursor: Math.max(0, Math.min(1, cursor)), dir };
}

export function strikeForgeAnvil(
  state: ForgeState,
  hasCharm: boolean,
  rng = Math.random
): { next: ForgeState; result: 'perfect' | 'good' | 'miss' | 'won' | 'lost' } {
  if (state.status !== 'playing') {
    return { next: state, result: state.status === 'won' ? 'won' : 'lost' };
  }

  const dist = Math.abs(state.cursor - state.sweetCenter);
  if (dist <= state.sweetHalfWidth) {
    const isPerfect = dist <= state.sweetHalfWidth * 0.4;
    const strikes = state.strikes + 1;
    const won = strikes >= FORGE_TARGET_STRIKES;
    const points = (isPerfect ? 140 : 95) + strikes * 25 + (won ? state.missesLeft * 30 : 0);
    return {
      result: won ? 'won' : isPerfect ? 'perfect' : 'good',
      next: {
        ...state,
        strikes,
        score: state.score + points,
        speed: 0.95 + strikes * 0.22,
        sweetCenter: 0.22 + rng() * 0.56,
        sweetHalfWidth: Math.max(0.065, (hasCharm ? 0.135 : 0.105) - strikes * 0.008),
        status: won ? 'won' : 'playing',
        lastFeedback: isPerfect ? 'perfect' : 'good',
      },
    };
  }

  const missesLeft = state.missesLeft - 1;
  const lost = missesLeft <= 0;
  return {
    result: lost ? 'lost' : 'miss',
    next: {
      ...state,
      missesLeft,
      status: lost ? 'lost' : 'playing',
      lastFeedback: 'miss',
    },
  };
}

// ============================================================================
// MINI-GAME 7: TIDAL CHART PAIRS (Veyra -> Reef Sunshard)
// ============================================================================

export type ReefRune = 'anchor' | 'compass' | 'whale' | 'shell' | 'star' | 'lantern';

export const REEF_RUNES: ReefRune[] = ['anchor', 'compass', 'whale', 'shell', 'star', 'lantern'];

export interface ReefCard {
  id: number;
  rune: ReefRune;
  matched: boolean;
}

export interface ReefState {
  cards: ReefCard[]; // 12 cards (6 pairs)
  flippedIndices: number[];
  turnsLeft: number;
  maxTurns: number;
  pairsFound: number;
  score: number;
  status: 'playing' | 'won' | 'lost';
}

export function createReefState(hasCharm: boolean, rng = Math.random): ReefState {
  const deck: ReefRune[] = [...REEF_RUNES, ...REEF_RUNES];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const maxTurns = hasCharm ? 15 : 13;
  return {
    cards: deck.map((rune, id) => ({ id, rune, matched: false })),
    flippedIndices: [],
    turnsLeft: maxTurns,
    maxTurns,
    pairsFound: 0,
    score: 0,
    status: 'playing',
  };
}

export function flipReefCard(
  state: ReefState,
  index: number
): { next: ReefState; outcome: 'first_flip' | 'match' | 'mismatch' | 'won' | 'lost' | 'ignored' } {
  if (
    state.status !== 'playing' ||
    index < 0 ||
    index >= state.cards.length ||
    state.cards[index].matched ||
    state.flippedIndices.includes(index) ||
    state.flippedIndices.length >= 2
  ) {
    return { next: state, outcome: 'ignored' };
  }

  const flipped = [...state.flippedIndices, index];
  if (flipped.length === 1) {
    return { next: { ...state, flippedIndices: flipped }, outcome: 'first_flip' };
  }

  const [a, b] = flipped;
  const isMatch = state.cards[a].rune === state.cards[b].rune;
  const turnsLeft = state.turnsLeft - 1;

  if (isMatch) {
    const cards = state.cards.map((c, idx) =>
      idx === a || idx === b ? { ...c, matched: true } : c
    );
    const pairsFound = state.pairsFound + 1;
    const won = pairsFound >= REEF_RUNES.length;
    const bonus = won ? turnsLeft * 40 : 0;
    return {
      outcome: won ? 'won' : 'match',
      next: {
        ...state,
        cards,
        flippedIndices: [],
        turnsLeft,
        pairsFound,
        score: state.score + 90 + bonus,
        status: won ? 'won' : 'playing',
      },
    };
  }

  const lost = turnsLeft <= 0;
  return {
    outcome: lost ? 'lost' : 'mismatch',
    next: {
      ...state,
      flippedIndices: flipped,
      turnsLeft,
      status: lost ? 'lost' : 'playing',
    },
  };
}

export function clearReefMismatch(state: ReefState): ReefState {
  if (state.status !== 'playing') return state;
  return { ...state, flippedIndices: [] };
}

// ============================================================================
// MINI-GAME 8: LANTERN WIND-CHIME (Soren -> Echo Sunshard)
// ============================================================================

export const CHIMES_TARGET_HITS = 12;
export const CHIMES_STRIKE_Y = 0.82; // normalized 0..1 vertical track

export interface ChimeNote {
  id: number;
  lane: 0 | 1 | 2 | 3;
  y: number; // 0 (top) -> 1 (bottom)
  speed: number;
}

export interface ChimesState {
  notes: ChimeNote[];
  nextId: number;
  hits: number;
  combo: number;
  hearts: number;
  maxHearts: number;
  score: number;
  spawnTimer: number;
  hitWindow: number;
  status: 'playing' | 'won' | 'lost';
}

export function createChimesState(hasCharm: boolean): ChimesState {
  return {
    notes: [],
    nextId: 1,
    hits: 0,
    combo: 0,
    hearts: hasCharm ? 5 : 4,
    maxHearts: hasCharm ? 5 : 4,
    score: 0,
    spawnTimer: 0.45,
    hitWindow: hasCharm ? 0.14 : 0.11,
    status: 'playing',
  };
}

export function stepChimesState(
  state: ChimesState,
  dt: number,
  rng = Math.random
): { next: ChimesState; event: 'missed_note' | 'lost' | 'none' } {
  if (state.status !== 'playing') return { next: state, event: 'none' };

  let hearts = state.hearts;
  let combo = state.combo;
  let event: 'missed_note' | 'lost' | 'none' = 'none';

  const surviving: ChimeNote[] = [];
  for (const n of state.notes) {
    const ny = n.y + n.speed * dt;
    if (ny > 1.02) {
      hearts = Math.max(0, hearts - 1);
      combo = 0;
      event = 'missed_note';
    } else {
      surviving.push({ ...n, y: ny });
    }
  }

  if (hearts <= 0) {
    return { next: { ...state, notes: surviving, hearts: 0, combo: 0, status: 'lost' }, event: 'lost' };
  }

  let spawnTimer = state.spawnTimer - dt;
  let nextId = state.nextId;
  if (spawnTimer <= 0) {
    const lane = Math.floor(rng() * 4) as 0 | 1 | 2 | 3;
    surviving.push({
      id: nextId++,
      lane,
      y: -0.05,
      speed: 0.46 + Math.min(0.22, state.hits * 0.018),
    });
    spawnTimer = Math.max(0.42, 0.78 - state.hits * 0.025);
  }

  return {
    next: { ...state, notes: surviving, nextId, hearts, combo, spawnTimer },
    event,
  };
}

export function pluckChimeLane(
  state: ChimesState,
  lane: 0 | 1 | 2 | 3
): { next: ChimesState; result: 'perfect' | 'good' | 'miss' | 'won' | 'lost' } {
  if (state.status !== 'playing') {
    return { next: state, result: state.status === 'won' ? 'won' : 'lost' };
  }

  let bestIdx = -1;
  let bestDist = Infinity;
  state.notes.forEach((n, i) => {
    if (n.lane !== lane) return;
    const d = Math.abs(n.y - CHIMES_STRIKE_Y);
    if (d <= state.hitWindow && d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  });

  if (bestIdx >= 0) {
    const isPerfect = bestDist <= state.hitWindow * 0.45;
    const notes = state.notes.filter((_, i) => i !== bestIdx);
    const hits = state.hits + 1;
    const combo = state.combo + 1;
    const won = hits >= CHIMES_TARGET_HITS;
    const points = (isPerfect ? 65 : 45) + Math.min(5, combo) * 10 + (won ? state.hearts * 35 : 0);
    return {
      result: won ? 'won' : isPerfect ? 'perfect' : 'good',
      next: {
        ...state,
        notes,
        hits,
        combo,
        score: state.score + points,
        status: won ? 'won' : 'playing',
      },
    };
  }

  const hearts = Math.max(0, state.hearts - 1);
  const lost = hearts <= 0;
  return {
    result: lost ? 'lost' : 'miss',
    next: {
      ...state,
      hearts,
      combo: 0,
      status: lost ? 'lost' : 'playing',
    },
  };
}
