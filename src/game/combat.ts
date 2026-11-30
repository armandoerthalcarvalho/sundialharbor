import { Direction, EnemySpawn, WeaponId } from './types';
import { ENEMY_SPAWNS, TILE_SIZE, WEAPONS } from './worldData';

export interface ActiveEnemy {
  id: string;
  spawn: EnemySpawn;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  state: 'patrol' | 'chase' | 'windup' | 'lunge' | 'recover';
  stateTimer: number;
  patrolAngle: number;
  lungeDirX: number;
  lungeDirY: number;
  hurtFlash: number;
  stunTimer: number;
  slowTimer: number;
}

export interface WeaponProjectile {
  id: number;
  weaponId: WeaponId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  armorPiercing: boolean;
  color: string;
  life: number;
  maxLife: number;
  radius: number;
  pierceLeft: number;
  hitEnemyIds: Set<string>;
}

export interface SlashEffect {
  weaponId: WeaponId;
  x: number;
  y: number;
  dirX: number;
  dirY: number;
  range: number;
  style: 'thrust' | 'dash' | 'slash' | 'cleave' | 'slam' | 'beam';
  color: string;
  timer: number;
  maxTimer: number;
}

export function directionToVector(facing: Direction): { x: number; y: number } {
  switch (facing) {
    case 'up':
      return { x: 0, y: -1 };
    case 'down':
      return { x: 0, y: 1 };
    case 'left':
      return { x: -1, y: 0 };
    case 'right':
      return { x: 1, y: 0 };
  }
}

export function createEnemyInstances(defeatedBossIds: string[] = []): ActiveEnemy[] {
  return ENEMY_SPAWNS.map((spawn, idx) => {
    const homeX = (spawn.x + 0.5) * TILE_SIZE;
    const homeY = (spawn.y + 0.5) * TILE_SIZE;
    const permanentlySlain = Boolean(spawn.isBoss && defeatedBossIds.includes(spawn.id));
    return {
      id: spawn.id,
      spawn,
      x: homeX,
      y: homeY,
      homeX,
      homeY,
      vx: 0,
      vy: 0,
      hp: spawn.maxHp,
      maxHp: spawn.maxHp,
      alive: !permanentlySlain,
      state: 'patrol',
      stateTimer: 0.4 + (idx % 3) * 0.4,
      patrolAngle: (idx * 1.7) % (Math.PI * 2),
      lungeDirX: 0,
      lungeDirY: 1,
      hurtFlash: 0,
      stunTimer: 0,
      slowTimer: 0,
    };
  });
}

export function computeWeaponPower(
  weaponId: WeaponId,
  shardCount: number
): {
  cooldown: number;
  damage: number;
  critChance: number;
} {
  const def = WEAPONS[weaponId];
  // Every Sunshard collected attunes your weapons: faster cooldown & higher Sun-Crit chance!
  const hasteFactor = Math.max(0.65, 1 - shardCount * 0.04);
  const bonusDmg = shardCount >= 6 ? 1 : 0;
  return {
    cooldown: Number((def.cooldown * hasteFactor).toFixed(3)),
    damage: def.damage + bonusDmg,
    critChance: Math.min(0.48, shardCount * 0.06),
  };
}

export function applyHitToEnemy(
  enemy: ActiveEnemy,
  rawDamage: number,
  armorPiercing: boolean,
  knockDirX: number,
  knockDirY: number,
  options: { stunSec?: number; slowSec?: number; isCrit?: boolean; canStandAt?: (x: number, y: number) => boolean } = {}
): { dealt: number; killed: boolean } {
  if (!enemy.alive) return { dealt: 0, killed: false };

  let dmg = rawDamage;
  if (options.isCrit) {
    dmg += 1;
  }
  // Armored enemies (Tide-Husk Crabs & Dread Corsair) reduce non-piercing damage!
  if (enemy.spawn.armored && !armorPiercing && !options.isCrit) {
    dmg = Math.max(1, dmg - 1);
  }

  enemy.hp = Math.max(0, enemy.hp - dmg);
  enemy.hurtFlash = 0.22;
  if (options.stunSec && options.stunSec > 0) {
    enemy.stunTimer = Math.max(enemy.stunTimer, options.stunSec);
  }
  if (options.slowSec && options.slowSec > 0) {
    enemy.slowTimer = Math.max(enemy.slowTimer, options.slowSec);
  }

  // Apply safe knockback
  const knockDist = enemy.spawn.isBoss ? 10 : 18;
  const nx = enemy.x + knockDirX * knockDist;
  const ny = enemy.y + knockDirY * knockDist;
  if (!options.canStandAt || options.canStandAt(nx, ny)) {
    enemy.x = nx;
    enemy.y = ny;
  }

  if (enemy.hp <= 0) {
    enemy.alive = false;
    return { dealt: dmg, killed: true };
  }
  return { dealt: dmg, killed: false };
}

export function resolveMeleeWeaponHit(
  weaponId: WeaponId,
  playerX: number,
  playerY: number,
  facing: Direction,
  enemies: ActiveEnemy[],
  shardCount: number,
  canStandAtFn?: (x: number, y: number) => boolean,
  rng = Math.random
): {
  hits: Array<{ enemy: ActiveEnemy; dealt: number; killed: boolean; isCrit: boolean }>;
} {
  const def = WEAPONS[weaponId];
  const power = computeWeaponPower(weaponId, shardCount);
  const dir = directionToVector(facing);
  const hits: Array<{ enemy: ActiveEnemy; dealt: number; killed: boolean; isCrit: boolean }> = [];

  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    const dx = enemy.x - playerX;
    const dy = enemy.y - playerY;
    const dist = Math.hypot(dx, dy);
    const enemyRad = enemy.spawn.isBoss ? 16 : 12;
    if (dist > def.range + enemyRad) continue;

    // Cleave & Slam hit 360 around player; Thrust/Slash/Dash check frontal cone
    if (def.style !== 'cleave' && def.style !== 'slam') {
      const nx = dist > 0.01 ? dx / dist : dir.x;
      const ny = dist > 0.01 ? dy / dist : dir.y;
      const dot = nx * dir.x + ny * dir.y;
      const minDot = def.style === 'slash' ? 0.15 : 0.45;
      if (dist > 14 && dot < minDot) continue;
    }

    const isCrit = rng() < power.critChance;
    const kLen = Math.max(0.01, dist);
    const res = applyHitToEnemy(
      enemy,
      power.damage,
      Boolean(def.armorPiercing),
      dx / kLen,
      dy / kLen,
      {
        stunSec: def.stunSec,
        slowSec: def.slowSec,
        isCrit,
        canStandAt: canStandAtFn,
      }
    );
    hits.push({ enemy, dealt: res.dealt, killed: res.killed, isCrit });
  }

  return { hits };
}

export function stepEnemiesAI(
  enemies: ActiveEnemy[],
  playerX: number,
  playerY: number,
  dt: number,
  canStandAtFn: (x: number, y: number) => boolean
): {
  playerHitBy: ActiveEnemy | null;
} {
  let playerHitBy: ActiveEnemy | null = null;

  for (const e of enemies) {
    if (!e.alive) continue;

    e.hurtFlash = Math.max(0, e.hurtFlash - dt);
    e.slowTimer = Math.max(0, e.slowTimer - dt);
    if (e.stunTimer > 0) {
      e.stunTimer = Math.max(0, e.stunTimer - dt);
      continue;
    }

    const speedMul = e.slowTimer > 0 ? 0.5 : 1;
    const dxPlayer = playerX - e.x;
    const dyPlayer = playerY - e.y;
    const distPlayer = Math.hypot(dxPlayer, dyPlayer);
    const distHome = Math.hypot(e.x - e.homeX, e.y - e.homeY);

    let moveX = 0;
    let moveY = 0;

    if (e.state === 'patrol') {
      e.patrolAngle += dt * 0.9;
      const targetX = e.homeX + Math.cos(e.patrolAngle) * (e.spawn.patrolRadius * 0.65);
      const targetY = e.homeY + Math.sin(e.patrolAngle * 1.2) * (e.spawn.patrolRadius * 0.5);
      const tdx = targetX - e.x;
      const tdy = targetY - e.y;
      const tdist = Math.hypot(tdx, tdy);
      if (tdist > 2) {
        moveX = (tdx / tdist) * e.spawn.speed * 0.52 * speedMul * dt;
        moveY = (tdy / tdist) * e.spawn.speed * 0.52 * speedMul * dt;
      }

      if (distPlayer <= e.spawn.aggroRadius && distHome < e.spawn.patrolRadius * 2.4) {
        e.state = 'chase';
        e.stateTimer = 0.25;
      }
    } else if (e.state === 'chase') {
      if (distPlayer > e.spawn.aggroRadius * 1.65 || distHome > e.spawn.patrolRadius * 2.8) {
        e.state = 'patrol';
      } else if (distPlayer <= (e.spawn.isBoss ? 78 : 56)) {
        // Telegraphed windup before lunging!
        e.state = 'windup';
        e.stateTimer = e.spawn.isBoss ? 0.36 : 0.42;
        const len = Math.max(0.01, distPlayer);
        e.lungeDirX = dxPlayer / len;
        e.lungeDirY = dyPlayer / len;
      } else {
        const len = Math.max(0.01, distPlayer);
        moveX = (dxPlayer / len) * e.spawn.speed * speedMul * dt;
        moveY = (dyPlayer / len) * e.spawn.speed * speedMul * dt;
      }
    } else if (e.state === 'windup') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'lunge';
        e.stateTimer = e.spawn.isBoss ? 0.34 : 0.28;
      }
    } else if (e.state === 'lunge') {
      const lungeSpeed = e.spawn.speed * (e.spawn.isBoss ? 2.45 : 2.1) * speedMul;
      moveX = e.lungeDirX * lungeSpeed * dt;
      moveY = e.lungeDirY * lungeSpeed * dt;
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'recover';
        e.stateTimer = e.spawn.isBoss ? 0.48 : 0.58;
      }
    } else if (e.state === 'recover') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = distPlayer <= e.spawn.aggroRadius * 1.4 ? 'chase' : 'patrol';
      }
    }

    if (moveX !== 0 && canStandAtFn(e.x + moveX, e.y)) {
      e.x += moveX;
    }
    if (moveY !== 0 && canStandAtFn(e.x, e.y + moveY)) {
      e.y += moveY;
    }

    const contactDist = e.spawn.isBoss ? 19 : 14;
    if (Math.hypot(playerX - e.x, playerY - e.y) <= contactDist && !playerHitBy) {
      playerHitBy = e;
    }
  }

  return { playerHitBy };
}
