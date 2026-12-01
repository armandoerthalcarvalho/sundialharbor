import {
  Direction,
  GameMode,
  IslandId,
  NearbyTarget,
  SaveData,
  SubState,
  TransitMode,
  TransitProgressSnapshot,
  Vec2,
} from './types';
import {
  getIslandAtTile,
  LIGHTHOUSE_PEDESTAL,
  LONG_BRIDGE_MIDPOINT,
  MAP_HEIGHT,
  MAP_WIDTH,
  NPCS,
  QUEST_ITEM_SPAWNS,
  SHARD_META,
  SHARD_ORDER,
  SHELL_SPAWNS,
  TILE_SIZE,
  TOTAL_SHARDS,
  WEAPONS,
  WORLD_PROPS,
  WORLD_TILES,
} from './worldData';
import {
  canStandAt,
  clampDt,
  findNearestInteractable,
  movePlayerWithCollision,
  PICKUP_RADIUS,
  PLAYER_BASE_SPEED,
  PLAYER_SWIFT_MULTIPLIER,
} from './physics';
import {
  ActiveEnemy,
  applyHitToEnemy,
  computeWeaponPower,
  createEnemyInstances,
  directionToVector,
  resolveMeleeWeaponHit,
  SlashEffect,
  stepEnemiesAI,
  WeaponProjectile,
} from './combat';
import { buildSpriteAtlas, SpriteAtlas } from './pixelSprites';
import { soundEngine } from './audio';
import {
  ActiveTransit,
  createActiveTransit,
  sampleTransitSnapshot,
  stepActiveTransit,
} from './transit';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface Seagull {
  x: number;
  y: number;
  vx: number;
  vy: number;
  wingPhase: number;
}

interface CloudShadow {
  x: number;
  y: number;
  rx: number;
  ry: number;
  vx: number;
  vy: number;
}

interface FireflyMote {
  x: number;
  y: number;
  phase: number;
  speed: number;
}

export interface EngineCallbacks {
  onNearbyChange: (target: NearbyTarget | null) => void;
  onShellPickup: (shellId: string) => void;
  onQuestItemPickup: (itemId: string, label: string) => void;
  onIslandVisit: (islandId: IslandId) => void;
  onCrossLongBridge: () => void;
  onInteract: (target: NearbyTarget) => void;
  onPlayerHit: (damage: number, enemyName: string) => void;
  onEnemyDefeated: (
    enemyId: string,
    enemyName: string,
    shellReward: number,
    isBoss: boolean,
    isArmored: boolean
  ) => void;
  onUnarmedAttempt: () => void;
  onCycleWeapon: () => void;
  onOpenHeliCharter: () => void;
  onTransitProgress: (snapshot: TransitProgressSnapshot | null) => void;
  onTransitArrive: (toIslandId: IslandId, mode: TransitMode, landPos: Vec2) => void;
  onPositionPersist: (x: number, y: number, facing: Direction, playTimeDelta: number) => void;
  onTogglePause: () => void;
  onToggleJournal: () => void;
  onToggleMute: () => void;
  onTitleStart: () => void;
}

const PARTICLE_POOL_SIZE = 200;

export class OverworldEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private atlas: SpriteAtlas;
  private callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private resizeObserver: ResizeObserver | null = null;

  private viewportW = 480;
  private viewportH = 300;
  private zoom = 3;
  private vignetteCanvas: HTMLCanvasElement | null = null;
  private minimapBase: HTMLCanvasElement | null = null;

  private mode: GameMode = 'title';
  private subState: SubState = 'explore';
  private saveSnapshot: SaveData;

  private playerX: number;
  private playerY: number;
  private playerFacing: Direction = 'down';
  private lastReportedIsland: IslandId;
  private walkDist = 0;
  private stepSoundDist = 0;
  private squashX = 1;
  private squashY = 1;
  private playerInvulnTimer = 0;
  private hurtBlinkTimer = 0;
  private attackCooldown = 0;
  private dashTimer = 0;
  private dashVx = 0;
  private dashVy = 0;

  private camX: number;
  private camY: number;
  private shakeTrauma = 0;
  private hitstopTimer = 0;
  private worldTime = 0;
  private persistAccum = 0;
  private playTimeAccum = 0;

  private activeTransit: ActiveTransit | null = null;
  private transitProgressAccum = 0;
  private transitLastPhase: TransitProgressSnapshot['phase'] | null = null;
  private transitWakeAccum = 0;

  private heldKeys = new Set<string>();
  private virtualDir = { x: 0, y: 0 };
  private lastNearbyId: string | null = null;
  private currentNearby: NearbyTarget | null = null;

  private enemies: ActiveEnemy[] = [];
  private projectiles: WeaponProjectile[] = [];
  private nextProjId = 1;
  private slashes: SlashEffect[] = [];

  private particles: Particle[] = [];
  private particleCursor = 0;
  private seagulls: Seagull[] = [];
  private clouds: CloudShadow[] = [];
  private motes: FireflyMote[] = [];
  private readonly minimapScale = 0.68;

  constructor(
    canvas: HTMLCanvasElement,
    initialSave: SaveData,
    callbacks: EngineCallbacks
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas2D context unavailable');
    this.ctx = ctx;
    this.atlas = buildSpriteAtlas();
    this.callbacks = callbacks;
    this.saveSnapshot = initialSave;

    this.playerX = initialSave.playerX;
    this.playerY = initialSave.playerY;
    this.playerFacing = initialSave.playerFacing;
    this.lastReportedIsland = initialSave.currentIsland;
    this.camX = this.playerX;
    this.camY = this.playerY;

    this.enemies = createEnemyInstances(initialSave.defeatedEnemyIds);

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        size: 2,
        color: '#fde08d',
      });
    }

    const worldW = MAP_WIDTH * TILE_SIZE;
    const worldH = MAP_HEIGHT * TILE_SIZE;

    for (let i = 0; i < 14; i++) {
      this.seagulls.push({
        x: (i * 251) % worldW,
        y: (i * 193) % worldH,
        vx: 16 + (i % 3) * 6,
        vy: -5 + (i % 2) * 10,
        wingPhase: i * 1.3,
      });
    }

    for (let i = 0; i < 7; i++) {
      this.clouds.push({
        x: (i * 431) % worldW,
        y: (i * 293) % worldH,
        rx: 75 + (i % 3) * 32,
        ry: 34 + (i % 2) * 16,
        vx: 7 + (i % 3) * 2.5,
        vy: 2.2,
      });
    }

    for (let i = 0; i < 28; i++) {
      this.motes.push({
        x: (i * 173 + 90) % worldW,
        y: (i * 131 + 70) % worldH,
        phase: i * 0.9,
        speed: 1.4 + (i % 4) * 0.4,
      });
    }

    this.bakeMinimapBase();
    this.measureViewport();
    this.bindEvents();
  }

  private bakeMinimapBase(): void {
    // 120x84 @ 1.25px => 150x105 crisp corner archipelago chart showing all 12 irregular islands!
    const scale = this.minimapScale;
    const c = document.createElement('canvas');
    c.width = Math.round(MAP_WIDTH * scale);
    c.height = Math.round(MAP_HEIGHT * scale);
    const mctx = c.getContext('2d');
    if (!mctx) return;

    const colorMap: Record<string, string> = {
      deep_water: '#0a182e',
      shallow_water: '#183f66',
      tide_pool: '#37829e',
      sand: '#d4b887',
      grass: '#386e54',
      flowers: '#528f6b',
      cobble: '#637591',
      wood_pier: '#9c6842',
      bridge: '#c9935e',
      cliff: '#3c4961',
      wall: '#dfd2b8',
      roof_red: '#bd4a3a',
      roof_blue: '#38628f',
      roof_brass: '#c4923f',
      roof_green: '#48a17a',
      lighthouse_base: '#f5b041',
      helipad: '#f7ca48',
    };

    for (let ty = 0; ty < MAP_HEIGHT; ty++) {
      for (let tx = 0; tx < MAP_WIDTH; tx++) {
        mctx.fillStyle = colorMap[WORLD_TILES[ty][tx]] ?? '#0a182e';
        mctx.fillRect(
          Math.floor(tx * scale),
          Math.floor(ty * scale),
          Math.ceil(scale),
          Math.ceil(scale)
        );
      }
    }
    this.minimapBase = c;
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = clampDt(rawDt);
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.unbindEvents();
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
  }

  public syncState(mode: GameMode, subState: SubState, save: SaveData): void {
    const prevMode = this.mode;
    const prevSub = this.subState;
    this.mode = mode;
    this.subState = subState;
    this.saveSnapshot = save;

    if (mode !== prevMode || subState !== prevSub) {
      this.clearHeldInputs();
    }

    if ((prevMode === 'title' || prevMode === 'dead') && mode === 'playing') {
      this.playerX = save.playerX;
      this.playerY = save.playerY;
      this.playerFacing = save.playerFacing;
      this.lastReportedIsland = save.currentIsland;
      this.camX = this.playerX;
      this.camY = this.playerY;
      this.playerInvulnTimer = 1.0;
      this.hurtBlinkTimer = 0;
      this.enemies = createEnemyInstances(save.defeatedEnemyIds);
      this.projectiles = [];
      this.slashes = [];
    }
  }

  public resetWorldForNewCampaign(save: SaveData): void {
    this.saveSnapshot = save;
    this.playerX = save.playerX;
    this.playerY = save.playerY;
    this.playerFacing = save.playerFacing;
    this.lastReportedIsland = save.currentIsland;
    this.camX = save.playerX;
    this.camY = save.playerY;
    this.playerInvulnTimer = 1.0;
    this.hurtBlinkTimer = 0;
    this.attackCooldown = 0;
    this.dashTimer = 0;
    this.activeTransit = null;
    this.callbacks.onTransitProgress(null);
    this.enemies = createEnemyInstances([]);
    this.projectiles = [];
    this.slashes = [];
  }

  public startTransit(fromId: IslandId, toId: IslandId, mode: TransitMode): void {
    const originOverride =
      mode === 'helicopter' ? { x: this.playerX, y: this.playerY } : undefined;
    const transit = createActiveTransit(fromId, toId, mode, originOverride);
    this.activeTransit = transit;
    this.transitProgressAccum = 0;
    this.transitLastPhase = null;
    this.transitWakeAccum = 0;
    this.currentNearby = null;
    this.lastNearbyId = null;
    this.callbacks.onNearbyChange(null);
    this.clearHeldInputs();
    this.projectiles = [];
    this.slashes = [];

    if (mode === 'helicopter') {
      soundEngine.playLighthouseRelight();
    } else {
      soundEngine.playShellPickup();
    }

    const snap = sampleTransitSnapshot(transit);
    this.transitLastPhase = snap.phase;
    this.callbacks.onTransitProgress(snap);
  }

  public setVirtualMove(dx: number, dy: number): void {
    this.virtualDir.x = dx;
    this.virtualDir.y = dy;
  }

  public triggerInteract(): void {
    if (this.mode !== 'playing' || this.subState !== 'explore') return;
    if (this.currentNearby) {
      soundEngine.playUiClick();
      this.callbacks.onInteract(this.currentNearby);
    }
  }

  public triggerAttack(): void {
    if (this.mode !== 'playing' || this.subState !== 'explore') return;
    if (this.attackCooldown > 0) return;

    const weaponId = this.saveSnapshot.equippedWeapon;
    if (!weaponId || !this.saveSnapshot.weapons[weaponId]) {
      this.callbacks.onUnarmedAttempt();
      return;
    }

    const def = WEAPONS[weaponId];
    const shardCount = SHARD_ORDER.filter((s) => this.saveSnapshot.shards[s]).length;
    const power = computeWeaponPower(weaponId, shardCount);
    this.attackCooldown = power.cooldown;

    const dir = directionToVector(this.playerFacing);
    this.squashX = 1.2;
    this.squashY = 0.84;

    if (def.style === 'projectile' || def.style === 'beam') {
      soundEngine.playHitPerfect();
      const speed = def.style === 'beam' ? 320 : 210;
      const life = def.range / speed;
      this.projectiles.push({
        id: this.nextProjId++,
        weaponId,
        x: this.playerX + dir.x * 10,
        y: this.playerY - 2 + dir.y * 10,
        vx: dir.x * speed,
        vy: dir.y * speed,
        damage: power.damage,
        armorPiercing: Boolean(def.armorPiercing),
        color: def.color,
        life,
        maxLife: life,
        radius: def.style === 'beam' ? 6 : 5,
        pierceLeft: def.style === 'beam' ? 3 : 1,
        hitEnemyIds: new Set<string>(),
      });
      if (def.style === 'beam') {
        this.slashes.push({
          weaponId,
          x: this.playerX,
          y: this.playerY - 2,
          dirX: dir.x,
          dirY: dir.y,
          range: def.range * 0.7,
          style: 'beam',
          color: def.color,
          timer: 0.16,
          maxTimer: 0.16,
        });
      }
      return;
    }

    // Melee / Dash / Cleave / Slam
    if (def.style === 'dash') {
      this.dashTimer = 0.16;
      this.dashVx = dir.x * 260;
      this.dashVy = dir.y * 260;
      this.playerInvulnTimer = Math.max(this.playerInvulnTimer, 0.28);
    }

    soundEngine.playUiClick();
    this.slashes.push({
      weaponId,
      x: this.playerX,
      y: this.playerY - 2,
      dirX: dir.x,
      dirY: dir.y,
      range: def.range,
      style: def.style,
      color: def.color,
      timer: 0.2,
      maxTimer: 0.2,
    });

    const { hits } = resolveMeleeWeaponHit(
      weaponId,
      this.playerX,
      this.playerY,
      this.playerFacing,
      this.enemies,
      shardCount,
      (x, y) => canStandAt(x, y, NPCS)
    );

    for (const h of hits) {
      this.onEnemyHitFeedback(h.enemy, h.killed, h.isCrit, def.color);
    }
  }

  private onEnemyHitFeedback(
    enemy: ActiveEnemy,
    killed: boolean,
    isCrit: boolean,
    color: string
  ): void {
    this.shakeTrauma = Math.min(1, this.shakeTrauma + (killed ? 0.5 : 0.25));
    this.hitstopTimer = killed ? 0.055 : 0.03;
    if (killed) {
      soundEngine.playShardFanfare();
    } else {
      soundEngine.playHitGood();
    }
    const count = killed ? 22 : isCrit ? 12 : 8;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const spd = 25 + Math.random() * 55;
      this.spawnParticle(
        enemy.x,
        enemy.y - 4,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd - 8,
        0.35 + Math.random() * 0.3,
        killed ? 3 : 2,
        isCrit ? '#fff3c4' : i % 2 === 0 ? color : '#ff6b6b'
      );
    }
    if (killed) {
      this.callbacks.onEnemyDefeated(
        enemy.id,
        enemy.spawn.name,
        enemy.spawn.shellReward,
        Boolean(enemy.spawn.isBoss),
        Boolean(enemy.spawn.armored)
      );
    }
  }

  public triggerCelebrationBurst(worldX?: number, worldY?: number, color = '#fde08d'): void {
    const cx = worldX ?? this.playerX;
    const cy = worldY ?? this.playerY;
    this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.45);
    this.hitstopTimer = 0.045;
    for (let i = 0; i < 28; i++) {
      const ang = (Math.PI * 2 * i) / 28 + Math.random() * 0.2;
      const spd = 32 + Math.random() * 68;
      this.spawnParticle(
        cx,
        cy - 6,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd - 14,
        0.55 + Math.random() * 0.45,
        2,
        i % 2 === 0 ? color : '#ffffff'
      );
    }
  }

  public clearHeldInputs(): void {
    this.heldKeys.clear();
    this.virtualDir.x = 0;
    this.virtualDir.y = 0;
  }

  public getPlayerPosition(): { x: number; y: number; facing: Direction } {
    return { x: this.playerX, y: this.playerY, facing: this.playerFacing };
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    life: number,
    size: number,
    color: string
  ): void {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.life = life;
    p.maxLife = life;
    p.size = size;
    p.color = color;
  }

  private measureViewport(): void {
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(320, Math.floor(rect.width));
    const cssH = Math.max(240, Math.floor(rect.height));

    this.zoom = cssW < 760 ? 2 : 3;

    const w = Math.ceil(cssW / this.zoom);
    const h = Math.ceil(cssH / this.zoom);

    this.viewportW = w;
    this.viewportH = h;
    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.imageSmoothingEnabled = false;

    const vigCanvas = document.createElement('canvas');
    vigCanvas.width = w;
    vigCanvas.height = h;
    const vctx = vigCanvas.getContext('2d');
    if (vctx) {
      const vig = vctx.createRadialGradient(
        w * 0.5,
        h * 0.5,
        Math.min(w, h) * 0.34,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.72
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(6, 11, 22, 0.36)');
      vctx.fillStyle = vig;
      vctx.fillRect(0, 0, w, h);
      this.vignetteCanvas = vigCanvas;
    }
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const key = e.key.toLowerCase();

    if (this.mode === 'title') {
      if ((key === 'enter' || key === ' ') && !e.repeat) {
        e.preventDefault();
        this.callbacks.onTitleStart();
      }
      return;
    }

    if (key === 'm' && !e.repeat) {
      e.preventDefault();
      this.callbacks.onToggleMute();
      return;
    }

    if ((key === 'escape' || key === 'p') && !e.repeat) {
      if (this.mode === 'playing' && this.subState === 'explore') {
        e.preventDefault();
        this.callbacks.onTogglePause();
        return;
      }
      if (this.mode === 'paused') {
        e.preventDefault();
        this.callbacks.onTogglePause();
        return;
      }
    }

    if (
      key === 'j' &&
      !e.repeat &&
      this.mode === 'playing' &&
      this.subState === 'explore'
    ) {
      e.preventDefault();
      this.callbacks.onToggleJournal();
      return;
    }

    if (this.mode !== 'playing' || this.subState !== 'explore') return;

    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      e.preventDefault();
      this.heldKeys.add(key);
    }

    if ((key === 'e' || key === ' ' || key === 'enter') && !e.repeat) {
      e.preventDefault();
      this.triggerInteract();
    }

    if (key === 'f' && !e.repeat) {
      e.preventDefault();
      this.triggerAttack();
    }

    if (key === 'q' && !e.repeat) {
      e.preventDefault();
      this.callbacks.onCycleWeapon();
    }

    if (key === 'h' && !e.repeat) {
      e.preventDefault();
      this.callbacks.onOpenHeliCharter();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.key.toLowerCase());
  };

  private handleCanvasPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0) return;
    if (this.mode === 'playing' && this.subState === 'explore') {
      this.triggerAttack();
    }
  };

  private handleBlur = (): void => {
    this.clearHeldInputs();
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearHeldInputs();
    }
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.canvas.addEventListener('pointerdown', this.handleCanvasPointerDown);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.measureViewport());
      this.resizeObserver.observe(this.canvas);
    }
  }

  private unbindEvents(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.canvas.removeEventListener('pointerdown', this.handleCanvasPointerDown);
  }

  private update(dt: number): void {
    if (this.mode === 'paused' || this.mode === 'dead') return;

    this.worldTime += dt;
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 1.9);
    this.playerInvulnTimer = Math.max(0, this.playerInvulnTimer - dt);
    this.hurtBlinkTimer = Math.max(0, this.hurtBlinkTimer - dt);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);

    const worldW = MAP_WIDTH * TILE_SIZE;
    const worldH = MAP_HEIGHT * TILE_SIZE;

    for (const g of this.seagulls) {
      g.x = (g.x + g.vx * dt + worldW) % worldW;
      g.y = (g.y + g.vy * dt + worldH) % worldH;
      g.wingPhase += dt * 5.2;
    }

    for (const c of this.clouds) {
      c.x = (c.x + c.vx * dt + worldW) % worldW;
      c.y = (c.y + c.vy * dt + worldH) % worldH;
    }

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 28 * dt;
      }
    }

    // Update slash visuals
    this.slashes = this.slashes
      .map((s) => ({ ...s, timer: s.timer - dt }))
      .filter((s) => s.timer > 0);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    // Scenic camera pan across Central Sundial Isle on Title screen
    if (this.mode === 'title') {
      const targetX = 76.5 * TILE_SIZE + Math.sin(this.worldTime * 0.25) * 145;
      const targetY = 52 * TILE_SIZE + Math.cos(this.worldTime * 0.2) * 90;
      this.camX += (targetX - this.camX) * Math.min(1, dt * 2);
      this.camY += (targetY - this.camY) * Math.min(1, dt * 2);
      return;
    }

    // Real-time animated Boat or Sky-Chopper transit across the archipelago!
    if (this.mode === 'playing' && this.subState === 'traveling' && this.activeTransit) {
      this.playTimeAccum += dt;
      const transit = this.activeTransit;
      const { arrived, snapshot } = stepActiveTransit(transit, dt);

      // Spawn water wake behind Ferry Boat or rotor downwash under Sky-Chopper
      this.transitWakeAccum += dt;
      if (transit.mode === 'boat' && snapshot.phase === 'cruising' && this.transitWakeAccum >= 0.06) {
        this.transitWakeAccum = 0;
        const perpX = -transit.headingY;
        const perpY = transit.headingX;
        const sternX = transit.x - transit.headingX * 14;
        const sternY = transit.y - transit.headingY * 10 + 4;
        for (const side of [-1, 1]) {
          this.spawnParticle(
            sternX + perpX * side * 4,
            sternY + perpY * side * 3,
            -transit.headingX * 14 + perpX * side * 12,
            -transit.headingY * 14 + perpY * side * 12 - 4,
            0.55,
            2,
            side > 0 ? '#d8f7ff' : '#85e0e6'
          );
        }
      } else if (
        transit.mode === 'helicopter' &&
        (snapshot.phase === 'boarding' || snapshot.phase === 'landing') &&
        this.transitWakeAccum >= 0.07
      ) {
        this.transitWakeAccum = 0;
        const ang = this.worldTime * 16;
        this.spawnParticle(
          transit.x + Math.cos(ang) * 12,
          transit.y + 8 + Math.sin(ang) * 6,
          Math.cos(ang) * 34,
          Math.sin(ang) * 18 - 6,
          0.35,
          2,
          '#d9ccb2'
        );
      }

      // Smooth cinematic camera tracking on moving vehicle
      this.camX += (transit.x - this.camX) * Math.min(1, dt * 10);
      this.camY += (transit.y - this.camY) * Math.min(1, dt * 10);

      this.transitProgressAccum += dt;
      if (arrived || snapshot.phase !== this.transitLastPhase || this.transitProgressAccum >= 0.09) {
        this.transitProgressAccum = 0;
        this.transitLastPhase = snapshot.phase;
        this.callbacks.onTransitProgress(arrived ? null : snapshot);
      }

      if (arrived) {
        const dest = transit.destinationLandPos;
        const toId = transit.toIslandId;
        const mode = transit.mode;
        this.playerX = dest.x;
        this.playerY = dest.y;
        this.playerFacing = 'down';
        this.lastReportedIsland = toId;
        this.playerInvulnTimer = 1.6;
        this.hurtBlinkTimer = 0;
        this.enemies = createEnemyInstances(this.saveSnapshot.defeatedEnemyIds);
        this.activeTransit = null;
        this.triggerCelebrationBurst(dest.x, dest.y, mode === 'helicopter' ? '#f5c542' : '#7ae3e0');
        soundEngine.playHitPerfect();
        this.callbacks.onTransitArrive(toId, mode, dest);
      }
      return;
    }

    if (this.mode === 'playing' && this.subState === 'explore') {
      this.playTimeAccum += dt;
      this.persistAccum += dt;

      let moveX = 0;
      let moveY = 0;
      if (this.dashTimer > 0) {
        this.dashTimer = Math.max(0, this.dashTimer - dt);
        moveX = this.dashVx * dt;
        moveY = this.dashVy * dt;
      } else {
        let ix = this.virtualDir.x;
        let iy = this.virtualDir.y;
        if (this.heldKeys.has('w') || this.heldKeys.has('arrowup')) iy -= 1;
        if (this.heldKeys.has('s') || this.heldKeys.has('arrowdown')) iy += 1;
        if (this.heldKeys.has('a') || this.heldKeys.has('arrowleft')) ix -= 1;
        if (this.heldKeys.has('d') || this.heldKeys.has('arrowright')) ix += 1;

        if (ix !== 0 || iy !== 0) {
          const len = Math.hypot(ix, iy);
          ix /= len;
          iy /= len;

          if (Math.abs(ix) > Math.abs(iy)) {
            this.playerFacing = ix < 0 ? 'left' : 'right';
          } else {
            this.playerFacing = iy < 0 ? 'up' : 'down';
          }

          const speed =
            PLAYER_BASE_SPEED *
            (this.saveSnapshot.upgrades.swift_sandals ? PLAYER_SWIFT_MULTIPLIER : 1);
          moveX = ix * speed * dt;
          moveY = iy * speed * dt;
        }
      }

      if (moveX !== 0 || moveY !== 0) {
        const nextPos = movePlayerWithCollision(this.playerX, this.playerY, moveX, moveY, NPCS);
        const moved = Math.hypot(nextPos.x - this.playerX, nextPos.y - this.playerY);
        this.playerX = nextPos.x;
        this.playerY = nextPos.y;
        this.walkDist += moved;
        this.stepSoundDist += moved;

        if (this.stepSoundDist > 26 && this.dashTimer <= 0) {
          this.stepSoundDist = 0;
          soundEngine.playStep();
          this.spawnParticle(
            this.playerX + (Math.random() - 0.5) * 6,
            this.playerY + 6,
            (Math.random() - 0.5) * 14,
            -8 - Math.random() * 10,
            0.28,
            2,
            '#d9ccb2'
          );
        }

        // Detect island changes when crossing bridges
        const tx = Math.floor(this.playerX / TILE_SIZE);
        const ty = Math.floor(this.playerY / TILE_SIZE);
        const islandNow = getIslandAtTile(tx, ty);
        if (islandNow && islandNow !== this.lastReportedIsland) {
          this.lastReportedIsland = islandNow;
          this.callbacks.onIslandVisit(islandNow);
        }
        // Detect pilgrimage onto the midpoint of the 65-tile Great Southern Causeway
        if (
          !this.saveSnapshot.crossedLongBridge &&
          tx >= LONG_BRIDGE_MIDPOINT.x1 &&
          tx <= LONG_BRIDGE_MIDPOINT.x2 &&
          ty >= LONG_BRIDGE_MIDPOINT.y1 &&
          ty <= LONG_BRIDGE_MIDPOINT.y2
        ) {
          this.callbacks.onCrossLongBridge();
        }
      } else {
        this.walkDist = 0;
      }

      this.squashX += (1 - this.squashX) * Math.min(1, dt * 12);
      this.squashY += (1 - this.squashY) * Math.min(1, dt * 12);

      // Update player projectiles
      const shardCount = SHARD_ORDER.filter((s) => this.saveSnapshot.shards[s]).length;
      const aliveProj: WeaponProjectile[] = [];
      for (const proj of this.projectiles) {
        proj.life -= dt;
        proj.x += proj.vx * dt;
        proj.y += proj.vy * dt;
        if (proj.life <= 0) continue;

        let consumed = false;
        for (const e of this.enemies) {
          if (!e.alive || proj.hitEnemyIds.has(e.id)) continue;
          const rad = e.spawn.isBoss ? 16 : 12;
          if (Math.hypot(proj.x - e.x, proj.y - e.y) <= proj.radius + rad) {
            proj.hitEnemyIds.add(e.id);
            const isCrit = Math.random() < Math.min(0.48, shardCount * 0.06);
            const len = Math.max(0.01, Math.hypot(proj.vx, proj.vy));
            const res = applyHitToEnemy(
              e,
              proj.damage,
              proj.armorPiercing,
              proj.vx / len,
              proj.vy / len,
              { isCrit, canStandAt: (x, y) => canStandAt(x, y, NPCS) }
            );
            this.onEnemyHitFeedback(e, res.killed, isCrit, proj.color);
            proj.pierceLeft -= 1;
            if (proj.pierceLeft <= 0) {
              consumed = true;
              break;
            }
          }
        }
        if (!consumed) aliveProj.push(proj);
      }
      this.projectiles = aliveProj;

      // Update Enemies AI & check player contact damage (PERMADEATH STAKES!)
      const { playerHitBy } = stepEnemiesAI(
        this.enemies,
        this.playerX,
        this.playerY,
        dt,
        (x, y) => canStandAt(x, y, NPCS)
      );
      if (playerHitBy && this.playerInvulnTimer <= 0) {
        this.playerInvulnTimer = 1.25;
        this.hurtBlinkTimer = 1.25;
        this.shakeTrauma = 0.85;
        this.hitstopTimer = 0.06;
        soundEngine.playMiss();
        // Knock Pip away from enemy
        const kdx = this.playerX - playerHitBy.x;
        const kdy = this.playerY - playerHitBy.y;
        const klen = Math.max(0.01, Math.hypot(kdx, kdy));
        const pushed = movePlayerWithCollision(
          this.playerX,
          this.playerY,
          (kdx / klen) * 20,
          (kdy / klen) * 20,
          NPCS
        );
        this.playerX = pushed.x;
        this.playerY = pushed.y;
        for (let i = 0; i < 16; i++) {
          const ang = (Math.PI * 2 * i) / 16;
          this.spawnParticle(
            this.playerX,
            this.playerY,
            Math.cos(ang) * 48,
            Math.sin(ang) * 48,
            0.4,
            2,
            '#ff4757'
          );
        }
        this.callbacks.onPlayerHit(playerHitBy.spawn.contactDamage, playerHitBy.spawn.name);
      }

      // Auto-collect Tide Shells
      for (const sh of SHELL_SPAWNS) {
        if (this.saveSnapshot.collectedShellIds.includes(sh.id)) continue;
        const sx = (sh.x + 0.5) * TILE_SIZE;
        const sy = (sh.y + 0.5) * TILE_SIZE;
        if (Math.hypot(this.playerX - sx, this.playerY - sy) < PICKUP_RADIUS) {
          soundEngine.playShellPickup();
          this.squashX = 1.24;
          this.squashY = 0.8;
          for (let i = 0; i < 12; i++) {
            const ang = (Math.PI * 2 * i) / 12;
            this.spawnParticle(sx, sy, Math.cos(ang) * 34, Math.sin(ang) * 34 - 10, 0.45, 2, '#9be7e5');
          }
          this.callbacks.onShellPickup(sh.id);
        }
      }

      // Auto-collect Side Quest Relics
      for (const item of QUEST_ITEM_SPAWNS) {
        if (this.saveSnapshot.collectedQuestItemIds.includes(item.id)) continue;
        const qx = (item.x + 0.5) * TILE_SIZE;
        const qy = (item.y + 0.5) * TILE_SIZE;
        if (Math.hypot(this.playerX - qx, this.playerY - qy) < PICKUP_RADIUS) {
          soundEngine.playShardFanfare();
          this.squashX = 1.28;
          this.squashY = 0.78;
          for (let i = 0; i < 16; i++) {
            const ang = (Math.PI * 2 * i) / 16;
            this.spawnParticle(qx, qy, Math.cos(ang) * 42, Math.sin(ang) * 42 - 12, 0.55, 2, '#fde08d');
          }
          this.callbacks.onQuestItemPickup(item.id, item.label);
        }
      }

      // Nearby interactables (NPCs, Lighthouse, Signpost, Ferry Docks, Helipads)
      const nearby = findNearestInteractable(this.playerX, this.playerY, NPCS);
      const nextId = nearby ? nearby.id : null;
      if (nextId !== this.lastNearbyId) {
        this.lastNearbyId = nextId;
        this.currentNearby = nearby;
        this.callbacks.onNearbyChange(nearby);
      } else {
        this.currentNearby = nearby;
      }

      if (this.persistAccum >= 3.0) {
        const delta = this.playTimeAccum;
        this.persistAccum = 0;
        this.playTimeAccum = 0;
        this.callbacks.onPositionPersist(this.playerX, this.playerY, this.playerFacing, delta);
      }
    }

    this.camX += (this.playerX - this.camX) * Math.min(1, dt * 8);
    this.camY += (this.playerY - this.camY) * Math.min(1, dt * 8);
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.viewportW;
    const h = this.viewportH;

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0e1d36';
    ctx.fillRect(0, 0, w, h);

    const worldW = MAP_WIDTH * TILE_SIZE;
    const worldH = MAP_HEIGHT * TILE_SIZE;

    const shakeMag = this.shakeTrauma * this.shakeTrauma * 5;
    const shakeX = shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
    const shakeY = shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * shakeMag : 0;

    const halfW = w / 2;
    const halfH = h / 2;
    const clampedCamX = Math.max(halfW, Math.min(worldW - halfW, this.camX));
    const clampedCamY = Math.max(halfH, Math.min(worldH - halfH, this.camY));
    const viewX = Math.round(clampedCamX - halfW + shakeX);
    const viewY = Math.round(clampedCamY - halfH + shakeY);

    ctx.save();
    ctx.translate(-viewX, -viewY);

    const startTx = Math.max(0, Math.floor(viewX / TILE_SIZE) - 1);
    const endTx = Math.min(MAP_WIDTH - 1, Math.ceil((viewX + w) / TILE_SIZE) + 1);
    const startTy = Math.max(0, Math.floor(viewY / TILE_SIZE) - 1);
    const endTy = Math.min(MAP_HEIGHT - 1, Math.ceil((viewY + h) / TILE_SIZE) + 1);

    const waterFrame = Math.floor(this.worldTime * 2.4) % 4;

    // 1. Tiles (only water tiles animate; land variants use deterministic spatial hash!)
    for (let ty = startTy; ty <= endTy; ty++) {
      for (let tx = startTx; tx <= endTx; tx++) {
        const type = WORLD_TILES[ty][tx];
        const frames = this.atlas.tiles[type];
        let frameIdx = 0;
        if (frames.length > 1) {
          if (type === 'deep_water' || type === 'shallow_water' || type === 'tide_pool') {
            frameIdx = (waterFrame + ((tx + ty) & 1)) % frames.length;
          } else {
            frameIdx = ((tx * 73 + ty * 37) >>> 0) % frames.length;
          }
        }
        ctx.drawImage(frames[frameIdx], tx * TILE_SIZE, ty * TILE_SIZE);
      }
    }

    // 2. 4-Edge Animated Shoreline Foam, Grass-to-Sand Soft Bevels & Cliff Drop Shadows
    const foamShift = Math.floor(Math.sin(this.worldTime * 3.1) * 1.3);
    for (let ty = startTy; ty <= endTy; ty++) {
      for (let tx = startTx; tx <= endTx; tx++) {
        const t = WORLD_TILES[ty][tx];
        const px = tx * TILE_SIZE;
        const py = ty * TILE_SIZE;

        if (t === 'shallow_water') {
          const isShore = (nx: number, ny: number) => {
            if (nx < 0 || ny < 0 || nx >= MAP_WIDTH || ny >= MAP_HEIGHT) return false;
            const nt = WORLD_TILES[ny][nx];
            return nt === 'sand' || nt === 'cliff' || nt === 'wood_pier';
          };
          ctx.fillStyle = 'rgba(218, 245, 255, 0.32)';
          if (isShore(tx, ty - 1)) ctx.fillRect(px + 2, py + 1 + foamShift, 20, 2);
          if (isShore(tx, ty + 1)) ctx.fillRect(px + 2, py + 21 - foamShift, 20, 2);
          if (isShore(tx - 1, ty)) ctx.fillRect(px + 1 + foamShift, py + 2, 2, 20);
          if (isShore(tx + 1, ty)) ctx.fillRect(px + 21 - foamShift, py + 2, 2, 20);
        } else if (t === 'sand') {
          // Soft warm turf overhang where grass borders sand
          ctx.fillStyle = 'rgba(46, 94, 68, 0.34)';
          if (ty > 0 && WORLD_TILES[ty - 1][tx] === 'grass') ctx.fillRect(px, py, TILE_SIZE, 2);
          if (tx > 0 && WORLD_TILES[ty][tx - 1] === 'grass') ctx.fillRect(px, py, 2, TILE_SIZE);
          if (tx < MAP_WIDTH - 1 && WORLD_TILES[ty][tx + 1] === 'grass')
            ctx.fillRect(px + TILE_SIZE - 2, py, 2, TILE_SIZE);
        }

        // Ground shadow cast south of cliffs & building walls for tactile depth
        if (t !== 'cliff' && t !== 'wall' && ty > 0) {
          const north = WORLD_TILES[ty - 1][tx];
          if (north === 'cliff' || north === 'wall') {
            ctx.fillStyle = 'rgba(7, 12, 22, 0.28)';
            ctx.fillRect(px, py, TILE_SIZE, 4);
          }
        }
      }
    }

    // 3. 8-Shard Lighthouse Pedestal
    const pedX = LIGHTHOUSE_PEDESTAL.x * TILE_SIZE;
    const pedY = LIGHTHOUSE_PEDESTAL.y * TILE_SIZE;
    const shardsCount = SHARD_ORDER.filter((s) => this.saveSnapshot.shards[s]).length;

    ctx.fillStyle = '#0c1524';
    ctx.fillRect(Math.round(pedX - 24), Math.round(pedY - 12), 48, 22);
    ctx.fillStyle = '#536278';
    ctx.fillRect(Math.round(pedX - 22), Math.round(pedY - 10), 44, 18);
    ctx.fillStyle = '#7385a1';
    ctx.fillRect(Math.round(pedX - 20), Math.round(pedY - 9), 40, 3);

    SHARD_ORDER.forEach((sId, idx) => {
      const sx = Math.round(pedX - 18 + idx * 5);
      const sy = Math.round(pedY - 2);
      const lit = this.saveSnapshot.shards[sId];
      ctx.fillStyle = '#0c1524';
      ctx.fillRect(sx - 1, sy - 4, 4, 8);
      ctx.fillStyle = lit ? SHARD_META[sId].color : '#1b283d';
      ctx.fillRect(sx, sy - 3, 2, 6);
      if (lit) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx, sy - 2, 1, 2);
      }
    });

    // 4. Tide Shells & Side Quest Relics
    for (const sh of SHELL_SPAWNS) {
      if (this.saveSnapshot.collectedShellIds.includes(sh.id)) continue;
      const sx = (sh.x + 0.5) * TILE_SIZE;
      const sy = (sh.y + 0.5) * TILE_SIZE;
      if (sx < viewX - 24 || sx > viewX + w + 24 || sy < viewY - 24 || sy > viewY + h + 24) continue;
      const bob = Math.sin(this.worldTime * 3.2 + sh.x * 1.1) * 1.8;
      ctx.fillStyle = 'rgba(91, 192, 190, 0.22)';
      ctx.beginPath();
      ctx.arc(sx, sy + 2, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(this.atlas.shell, Math.round(sx - 10), Math.round(sy - 10 + bob));
    }

    for (const item of QUEST_ITEM_SPAWNS) {
      if (this.saveSnapshot.collectedQuestItemIds.includes(item.id)) continue;
      const qx = (item.x + 0.5) * TILE_SIZE;
      const qy = (item.y + 0.5) * TILE_SIZE;
      if (qx < viewX - 24 || qx > viewX + w + 24 || qy < viewY - 24 || qy > viewY + h + 24) continue;
      const bob = Math.sin(this.worldTime * 3.8 + item.x) * 2.2;
      ctx.fillStyle = 'rgba(253, 224, 141, 0.24)';
      ctx.beginPath();
      ctx.arc(qx, qy + 1, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(this.atlas.questItems[item.kind], Math.round(qx - 10), Math.round(qy - 10 + bob));
    }

    // 5. Y-Sorted World Props, NPCs, Enemies & Pip
    interface Drawable {
      y: number;
      draw: () => void;
    }
    const drawList: Drawable[] = [];
    let lanternIndex = 0;

    for (const prop of WORLD_PROPS) {
      const px = prop.x * TILE_SIZE;
      const py = prop.y * TILE_SIZE;
      if (px < viewX - 90 || px > viewX + w + 90 || py < viewY - 120 || py > viewY + h + 90) {
        if (prop.kind === 'lantern') lanternIndex++;
        continue;
      }

      if (prop.kind === 'lighthouse_tower') {
        drawList.push({
          y: py + 44,
          draw: () => {
            const drawX = Math.round(px - 36);
            const drawY = Math.round(py - 68);
            ctx.drawImage(this.atlas.lighthouse, drawX, drawY);

            const glowPower = this.saveSnapshot.lighthouseLit
              ? 1.0
              : Math.max(0.22, (shardsCount / TOTAL_SHARDS) * 0.9);
            const bx = drawX + 36;
            const by = drawY + 19;
            ctx.save();
            ctx.translate(bx, by);
            ctx.rotate(this.worldTime * (this.saveSnapshot.lighthouseLit ? 0.65 : 0.35));
            const beamLen = 165 * glowPower;
            ctx.fillStyle = `rgba(255, 240, 179, ${0.26 * glowPower})`;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, beamLen, -0.22, 0.22);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, beamLen, Math.PI - 0.22, Math.PI + 0.22);
            ctx.closePath();
            ctx.fill();
            ctx.restore();

            ctx.fillStyle = this.saveSnapshot.lighthouseLit ? '#fff7d1' : '#f5b841';
            ctx.fillRect(drawX + 26, drawY + 14, 20, 11);
          },
        });
      } else if (prop.kind === 'lantern') {
        const idx = lanternIndex++;
        const isLit = this.saveSnapshot.lighthouseLit || idx < 4 + shardsCount * 2;
        drawList.push({
          y: py + 22,
          draw: () => {
            if (isLit) {
              const pulse = Math.sin(this.worldTime * 4.5 + idx * 1.7) * 2;
              ctx.fillStyle = 'rgba(245, 184, 65, 0.13)';
              ctx.beginPath();
              ctx.arc(px + 12, py + 4, 24 + pulse, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = 'rgba(255, 232, 153, 0.22)';
              ctx.beginPath();
              ctx.arc(px + 12, py + 4, 12 + pulse * 0.5, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.drawImage(
              isLit ? this.atlas.lanternLit : this.atlas.lanternUnlit,
              Math.round(px),
              Math.round(py - 8)
            );
          },
        });
      } else if (prop.kind === 'pine') {
        drawList.push({
          y: py + 22,
          draw: () => {
            const sway = Math.sin(this.worldTime * 1.4 + prop.x) * 0.8;
            ctx.fillStyle = 'rgba(7, 11, 20, 0.35)';
            ctx.beginPath();
            ctx.ellipse(Math.round(px + 12), Math.round(py + 21), 11, 4.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.drawImage(this.atlas.pine, Math.round(px - 4 + sway), Math.round(py - 18));
          },
        });
      } else if (prop.kind === 'boat') {
        drawList.push({
          y: py + 18,
          draw: () => {
            const bob = Math.sin(this.worldTime * 2 + prop.x) * 2;
            ctx.drawImage(this.atlas.boat, Math.round(px - 6), Math.round(py + bob));
          },
        });
      } else if (prop.kind === 'helicopter') {
        drawList.push({
          y: py + 24,
          draw: () => {
            const hover = Math.sin(this.worldTime * 3) * 0.7;
            ctx.fillStyle = 'rgba(7, 11, 20, 0.42)';
            ctx.beginPath();
            ctx.ellipse(Math.round(px + 12), Math.round(py + 16), 18, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.drawImage(this.atlas.helicopter, Math.round(px - 12), Math.round(py - 8 + hover));
            // Spinning rotor blur
            const spinW = Math.sin(this.worldTime * 22) > 0 ? 34 : 18;
            ctx.fillStyle = 'rgba(220, 234, 250, 0.55)';
            ctx.fillRect(Math.round(px + 12 - spinW / 2), Math.round(py - 5 + hover), spinW, 2);
          },
        });
      } else if (prop.kind === 'ferry_post') {
        drawList.push({
          y: py + 20,
          draw: () => {
            ctx.drawImage(this.atlas.ferryPost, Math.round(px), Math.round(py - 8));
          },
        });
      } else if (prop.kind === 'fountain') {
        drawList.push({
          y: py + 20,
          draw: () => {
            ctx.drawImage(this.atlas.fountain, Math.round(px - 18), Math.round(py - 14));
            const drop = Math.abs(Math.sin(this.worldTime * 5)) * 4;
            ctx.fillStyle = '#c4f5ff';
            ctx.fillRect(Math.round(px - 4), Math.round(py - 6 - drop), 2, 2);
            ctx.fillRect(Math.round(px + 3), Math.round(py - 5 - (4 - drop)), 2, 2);
          },
        });
      } else if (prop.kind === 'shipwreck') {
        drawList.push({
          y: py + 22,
          draw: () => {
            ctx.fillStyle = 'rgba(7, 11, 20, 0.38)';
            ctx.beginPath();
            ctx.ellipse(Math.round(px + 12), Math.round(py + 18), 20, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.drawImage(this.atlas.shipwreck, Math.round(px - 10), Math.round(py - 8));
          },
        });
      } else if (prop.kind === 'sea_rock') {
        drawList.push({
          y: py + 18,
          draw: () => {
            const ringR = 14 + Math.sin(this.worldTime * 2.8 + prop.x) * 1.4;
            ctx.strokeStyle = 'rgba(210, 245, 255, 0.28)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(Math.round(px + 12), Math.round(py + 14), ringR, 6, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.drawImage(this.atlas.seaRock, Math.round(px - 2), Math.round(py - 4));
          },
        });
      } else {
        const spriteMap = {
          crate: this.atlas.crate,
          sundial: this.atlas.sundial,
          oven: this.atlas.oven,
          telescope: this.atlas.telescope,
          signpost: this.atlas.signpost,
          anvil: this.atlas.anvil,
          greenhouse_planter: this.atlas.greenhousePlanter,
          harp_stand: this.atlas.harpStand,
          chart_table: this.atlas.chartTable,
        };
        const sprite = spriteMap[prop.kind];
        drawList.push({
          y: py + 20,
          draw: () => {
            ctx.drawImage(sprite, Math.round(px), Math.round(py - 2));
          },
        });
      }
    }

    // NPCs
    for (const npc of NPCS) {
      const nx = (npc.x + 0.5) * TILE_SIZE;
      const ny = (npc.y + 0.5) * TILE_SIZE;
      if (nx < viewX - 36 || nx > viewX + w + 36 || ny < viewY - 36 || ny > viewY + h + 36) continue;
      const hasShardPending = npc.shardId ? !this.saveSnapshot.shards[npc.shardId] : false;
      const orinReady =
        npc.id === 'orin' && shardsCount === TOTAL_SHARDS && !this.saveSnapshot.lighthouseLit;

      drawList.push({
        y: ny + 9,
        draw: () => {
          ctx.fillStyle = 'rgba(7, 11, 20, 0.45)';
          ctx.beginPath();
          ctx.ellipse(Math.round(nx), Math.round(ny + 9), 7.5, 3.5, 0, 0, Math.PI * 2);
          ctx.fill();

          const idleBob = Math.sin(this.worldTime * 2.5 + npc.x) > 0.65 ? -1 : 0;
          const sprite = this.atlas.characters[npc.id][npc.facing][0];
          ctx.drawImage(sprite, Math.round(nx - 12), Math.round(ny - 15 + idleBob));

          if (hasShardPending || orinReady) {
            const my = Math.round(ny - 24 + Math.sin(this.worldTime * 4 + npc.x) * 2);
            const mx = Math.round(nx);
            ctx.fillStyle = '#0c1524';
            ctx.beginPath();
            ctx.moveTo(mx, my - 6);
            ctx.lineTo(mx + 6, my);
            ctx.lineTo(mx, my + 6);
            ctx.lineTo(mx - 6, my);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = npc.accentColor;
            ctx.beginPath();
            ctx.moveTo(mx, my - 4.5);
            ctx.lineTo(mx + 4.5, my);
            ctx.lineTo(mx, my + 4.5);
            ctx.lineTo(mx - 4.5, my);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#fff9db';
            ctx.fillRect(mx - 1, my - 1, 2, 2);
          }
        },
      });
    }

    // Roaming Enemies & Dread Corsair Boss
    const enemyFrame = Math.floor(this.worldTime * 4.5) % 2;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (e.x < viewX - 40 || e.x > viewX + w + 40 || e.y < viewY - 40 || e.y > viewY + h + 40) {
        continue;
      }

      drawList.push({
        y: e.y + 10,
        draw: () => {
          const isBoss = Boolean(e.spawn.isBoss);
          const half = isBoss ? 16 : 12;

          // Crimson danger telegraph aura when winding up a lunge!
          if (e.state === 'windup' || e.state === 'lunge') {
            ctx.fillStyle =
              e.state === 'windup' ? 'rgba(255, 59, 92, 0.35)' : 'rgba(255, 59, 92, 0.5)';
            ctx.beginPath();
            ctx.arc(Math.round(e.x), Math.round(e.y), isBoss ? 22 : 16, 0, Math.PI * 2);
            ctx.fill();
          }

          // Ground shadow
          ctx.fillStyle = 'rgba(7, 11, 20, 0.52)';
          ctx.beginPath();
          ctx.ellipse(Math.round(e.x), Math.round(e.y + 9), isBoss ? 12 : 8, 4, 0, 0, Math.PI * 2);
          ctx.fill();

          const sprite = this.atlas.enemies[e.spawn.kind][enemyFrame];
          const jitterX = e.state === 'windup' ? (Math.sin(this.worldTime * 45) > 0 ? 1 : -1) : 0;
          ctx.drawImage(sprite, Math.round(e.x - half + jitterX), Math.round(e.y - half - 2));

          // Hit flash overlay
          if (e.hurtFlash > 0) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
            ctx.fillRect(Math.round(e.x - half + 4), Math.round(e.y - half), half * 2 - 8, half * 2 - 4);
          }

          // Stun stars
          if (e.stunTimer > 0) {
            ctx.fillStyle = '#fde08d';
            const sx = Math.round(e.x + Math.sin(this.worldTime * 12) * 7);
            ctx.fillRect(sx - 1, Math.round(e.y - half - 7), 3, 3);
          }

          // Crisp HP bar above enemy
          const barW = isBoss ? 30 : 20;
          const bx = Math.round(e.x - barW / 2);
          const by = Math.round(e.y - half - 6);
          ctx.fillStyle = '#0b1220';
          ctx.fillRect(bx - 1, by - 1, barW + 2, 5);
          ctx.fillStyle = '#381520';
          ctx.fillRect(bx, by, barW, 3);
          ctx.fillStyle = isBoss ? '#ff3b5c' : e.spawn.armored ? '#f08c3a' : '#e85d75';
          ctx.fillRect(bx, by, Math.max(1, Math.round((e.hp / e.maxHp) * barW)), 3);
        },
      });
    }

    // Player (Pip) — hidden while boarded inside active Boat or Sky-Chopper
    if (!this.activeTransit) {
      drawList.push({
        y: this.playerY + 9,
        draw: () => {
          const blinkOff = this.hurtBlinkTimer > 0 && Math.floor(this.worldTime * 16) % 2 === 0;
          ctx.fillStyle = 'rgba(7, 11, 20, 0.5)';
          ctx.beginPath();
          ctx.ellipse(
            Math.round(this.playerX),
            Math.round(this.playerY + 9),
            8,
            3.5,
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();

          if (!blinkOff) {
            const walkFrame =
              this.walkDist > 0.1 ? (((Math.floor(this.walkDist / 10) % 2) + 1) as 1 | 2) : 0;
            const sprite = this.atlas.characters.pip[this.playerFacing][walkFrame];

            ctx.save();
            ctx.translate(Math.round(this.playerX), Math.round(this.playerY + 9));
            ctx.scale(this.squashX, this.squashY);
            ctx.drawImage(sprite, -12, -23);
            ctx.restore();
          }

          const glowR = this.saveSnapshot.upgrades.lantern_charm ? 32 : 24;
          ctx.fillStyle = 'rgba(245, 184, 65, 0.11)';
          ctx.beginPath();
          ctx.arc(this.playerX, this.playerY - 3, glowR, 0, Math.PI * 2);
          ctx.fill();
        },
      });
    } else if (this.activeTransit.mode === 'boat') {
      // Sailing Harbor Ferry Boat (water-level, Y-sorted with props)
      const tr = this.activeTransit;
      drawList.push({
        y: tr.y + 12,
        draw: () => {
          const bob = Math.sin(this.worldTime * 5.2) * 1.6;
          const flip = tr.headingX < -0.15;

          // Subtle water displacement ring
          ctx.fillStyle = 'rgba(180, 240, 255, 0.28)';
          ctx.beginPath();
          ctx.ellipse(Math.round(tr.x), Math.round(tr.y + 7), 18, 6, 0, 0, Math.PI * 2);
          ctx.fill();

          // Warm bow lantern glow
          ctx.fillStyle = 'rgba(255, 224, 130, 0.22)';
          ctx.beginPath();
          ctx.arc(Math.round(tr.x + (flip ? -12 : 12)), Math.round(tr.y - 2 + bob), 18, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.translate(Math.round(tr.x), Math.round(tr.y + bob));
          if (flip) ctx.scale(-1, 1);
          ctx.drawImage(this.atlas.ferryBoat, -20, -18);
          ctx.restore();
        },
      });
    }

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) {
      item.draw();
    }

    // 5b. Weapon Slash & Beam Visuals
    for (const sl of this.slashes) {
      const alpha = Math.max(0, sl.timer / sl.maxTimer);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (sl.style === 'cleave' || sl.style === 'slam') {
        ctx.strokeStyle = sl.color;
        ctx.lineWidth = sl.style === 'slam' ? 4 : 3;
        ctx.beginPath();
        ctx.arc(sl.x, sl.y, sl.range * (1 - alpha * 0.35), 0, Math.PI * 2);
        ctx.stroke();
      } else if (sl.style === 'beam') {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sl.x, sl.y);
        ctx.lineTo(sl.x + sl.dirX * sl.range, sl.y + sl.dirY * sl.range);
        ctx.stroke();
        ctx.strokeStyle = sl.color;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        // Directional thrust / slash / dash arc
        const baseAng = Math.atan2(sl.dirY, sl.dirX);
        ctx.strokeStyle = sl.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(sl.x, sl.y, sl.range * 0.68, baseAng - 0.85, baseAng + 0.85);
        ctx.stroke();
        ctx.strokeStyle = '#fff9db';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sl.x + sl.dirX * 8, sl.y + sl.dirY * 8);
        ctx.lineTo(sl.x + sl.dirX * sl.range * 0.85, sl.y + sl.dirY * sl.range * 0.85);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 5c. Weapon Projectiles
    for (const proj of this.projectiles) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(Math.round(proj.x), Math.round(proj.y), proj.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = proj.color;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 6. Particles
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // 7. Drifting Cloud Shadows, Golden Twilight Motes & Overhead Seagulls
    ctx.fillStyle = 'rgba(6, 12, 24, 0.11)';
    for (const c of this.clouds) {
      if (c.x < viewX - c.rx * 2 || c.x > viewX + w + c.rx * 2 || c.y < viewY - c.ry * 2 || c.y > viewY + h + c.ry * 2) {
        continue;
      }
      ctx.beginPath();
      ctx.ellipse(Math.round(c.x), Math.round(c.y), c.rx, c.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const m of this.motes) {
      const mx = m.x + Math.sin(this.worldTime * m.speed + m.phase) * 14;
      const my = m.y + Math.cos(this.worldTime * (m.speed * 0.7) + m.phase) * 10;
      if (mx < viewX - 10 || mx > viewX + w + 10 || my < viewY - 10 || my > viewY + h + 10) continue;
      const alpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(this.worldTime * 3.4 + m.phase));
      ctx.fillStyle = `rgba(255, 224, 138, ${alpha.toFixed(2)})`;
      ctx.fillRect(Math.round(mx), Math.round(my), 2, 2);
    }

    for (const g of this.seagulls) {
      const gx = Math.round(g.x);
      const gy = Math.round(g.y);
      const flap = Math.sin(g.wingPhase) > 0 ? -2 : 1;
      ctx.fillStyle = 'rgba(7, 11, 20, 0.18)';
      ctx.fillRect(gx - 2, gy + 14, 5, 2);
      ctx.fillStyle = '#f2f7fc';
      ctx.fillRect(gx - 3, gy + flap, 3, 1);
      ctx.fillRect(gx, gy, 2, 2);
      ctx.fillRect(gx + 2, gy + flap, 3, 1);
    }

    // 7b. Active Sky-Chopper Aerial Flight (rendered high above terrain, trees & islands!)
    if (this.activeTransit && this.activeTransit.mode === 'helicopter') {
      const tr = this.activeTransit;
      const alt = tr.altitude;
      const liftY = alt * 30;
      const shadowScale = 1 - alt * 0.34;
      const bodyScale = 1 + alt * 0.16;
      const flip = tr.headingX < -0.1;

      // Ground altitude shadow
      ctx.fillStyle = `rgba(7, 11, 20, ${(0.42 - alt * 0.16).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(
        Math.round(tr.x),
        Math.round(tr.y + 14 + alt * 20),
        Math.round(20 * shadowScale),
        Math.round(7 * shadowScale),
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      ctx.save();
      ctx.translate(Math.round(tr.x), Math.round(tr.y - liftY));
      ctx.scale(flip ? -bodyScale : bodyScale, bodyScale);
      // Forward pitch tilt while cruising fast
      const pitch = alt > 0.7 ? 0.08 : 0;
      ctx.rotate(pitch);

      // Searchlight cone when aloft
      if (alt > 0.3) {
        ctx.fillStyle = 'rgba(255, 240, 170, 0.14)';
        ctx.beginPath();
        ctx.moveTo(14, 2);
        ctx.lineTo(44, 18);
        ctx.lineTo(26, 26);
        ctx.closePath();
        ctx.fill();
      }

      ctx.drawImage(this.atlas.helicopter, -24, -18);

      // Fast-spinning translucent rotor disc + blade streak
      ctx.fillStyle = 'rgba(225, 240, 255, 0.24)';
      ctx.beginPath();
      ctx.ellipse(2, -13, 21, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      const bladeW = 14 + Math.abs(Math.sin(this.worldTime * 42)) * 28;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fillRect(Math.round(2 - bladeW / 2), -14, Math.round(bladeW), 2);

      // Blinking crimson tail beacon
      if (Math.floor(this.worldTime * 8) % 2 === 0) {
        ctx.fillStyle = '#ff4d6d';
        ctx.fillRect(-21, -7, 3, 3);
      }
      ctx.restore();
    }

    // 8. Diegetic interact [E] badge
    if (this.mode === 'playing' && this.subState === 'explore' && this.currentNearby) {
      const t = this.currentNearby;
      const py = Math.round(t.y - 28 + Math.sin(this.worldTime * 5) * 2);
      ctx.fillStyle = '#0e1726';
      ctx.fillRect(Math.round(t.x - 7), py - 6, 14, 12);
      ctx.strokeStyle = '#f5b041';
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(t.x - 6.5), py - 5.5, 13, 11);
      ctx.fillStyle = '#fde08d';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('E', Math.round(t.x), py);
    }

    ctx.restore();

    // 9. Atmosphere tint & vignette
    const duskAlpha = this.saveSnapshot.lighthouseLit
      ? 0.04
      : Math.max(0.06, 0.26 - (shardsCount / TOTAL_SHARDS) * 0.19);
    ctx.fillStyle = this.saveSnapshot.lighthouseLit
      ? `rgba(255, 214, 130, ${duskAlpha})`
      : `rgba(12, 24, 48, ${duskAlpha})`;
    ctx.fillRect(0, 0, w, h);

    if (this.vignetteCanvas) {
      ctx.drawImage(this.vignetteCanvas, 0, 0);
    }

    // 10. Crisp Brass-Framed 12-Island Archipelago Corner Minimap (Explore + Live Voyage Tracking!)
    if (
      this.mode === 'playing' &&
      (this.subState === 'explore' || this.subState === 'traveling') &&
      this.minimapBase &&
      w >= 360
    ) {
      const mw = this.minimapBase.width;
      const mh = this.minimapBase.height;
      const mx = w - mw - 10;
      const my = h - mh - 10;

      ctx.fillStyle = '#09111f';
      ctx.fillRect(mx - 4, my - 4, mw + 8, mh + 8);
      ctx.strokeStyle = '#b89152';
      ctx.lineWidth = 1;
      ctx.strokeRect(mx - 3.5, my - 3.5, mw + 7, mh + 7);
      // Brass corner pins
      ctx.fillStyle = '#f5d07a';
      ctx.fillRect(mx - 4, my - 4, 2, 2);
      ctx.fillRect(mx + mw + 2, my - 4, 2, 2);
      ctx.fillRect(mx - 4, my + mh + 2, 2, 2);
      ctx.fillRect(mx + mw + 2, my + mh + 2, 2, 2);

      ctx.drawImage(this.minimapBase, mx, my);

      const scale = this.minimapScale;

      // Tiny compass N indicator in top-right of minimap
      ctx.fillStyle = 'rgba(9, 17, 31, 0.78)';
      ctx.fillRect(mx + mw - 11, my + 2, 9, 9);
      ctx.fillStyle = '#fde08d';
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('N', mx + mw - 6.5, my + 6.5);

      // Remaining Sunshard beacons
      for (const npc of NPCS) {
        if (npc.shardId && !this.saveSnapshot.shards[npc.shardId]) {
          ctx.fillStyle = npc.accentColor;
          ctx.fillRect(
            Math.round(mx + npc.x * scale - 1),
            Math.round(my + npc.y * scale - 1),
            3,
            3
          );
        }
      }

      // Live hostile enemies as pulsing crimson dots
      const pulse = Math.sin(this.worldTime * 6) > 0;
      ctx.fillStyle = pulse ? '#ff3b5c' : '#b8253d';
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const ex = Math.round(mx + (e.x / TILE_SIZE) * scale);
        const ey = Math.round(my + (e.y / TILE_SIZE) * scale);
        ctx.fillRect(ex - 1, ey - 1, e.spawn.isBoss ? 3 : 2, e.spawn.isBoss ? 3 : 2);
      }

      // Spyglass radar reveals uncollected Shells & Quest relics
      if (this.saveSnapshot.sideQuests.lost_lenses === 'completed') {
        ctx.fillStyle = '#87e5e0';
        for (const sh of SHELL_SPAWNS) {
          if (!this.saveSnapshot.collectedShellIds.includes(sh.id)) {
            ctx.fillRect(Math.round(mx + sh.x * scale), Math.round(my + sh.y * scale), 2, 2);
          }
        }
        ctx.fillStyle = '#a6f2c0';
        for (const qi of QUEST_ITEM_SPAWNS) {
          if (!this.saveSnapshot.collectedQuestItemIds.includes(qi.id)) {
            ctx.fillRect(Math.round(mx + qi.x * scale), Math.round(my + qi.y * scale), 2, 2);
          }
        }
      }

      // Active Voyage Route Polyline + Moving Vehicle Beacon
      if (this.activeTransit) {
        const tr = this.activeTransit;
        ctx.save();
        ctx.strokeStyle = tr.mode === 'helicopter' ? '#fde08d' : '#7ae3e0';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        tr.waypoints.forEach((wp, i) => {
          const wx = mx + (wp.x / TILE_SIZE) * scale;
          const wy = my + (wp.y / TILE_SIZE) * scale;
          if (i === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        });
        ctx.stroke();
        ctx.restore();

        // Destination beacon ring
        const lastWp = tr.waypoints[tr.waypoints.length - 1];
        const dx = Math.round(mx + (lastWp.x / TILE_SIZE) * scale);
        const dy = Math.round(my + (lastWp.y / TILE_SIZE) * scale);
        ctx.strokeStyle = tr.mode === 'helicopter' ? '#f5b041' : '#5bc0be';
        ctx.lineWidth = 1;
        ctx.strokeRect(dx - 2.5, dy - 2.5, 5, 5);

        // Live moving vehicle dot
        const vx = Math.round(mx + (tr.x / TILE_SIZE) * scale);
        const vy = Math.round(my + (tr.y / TILE_SIZE) * scale);
        ctx.fillStyle = '#09111f';
        ctx.fillRect(vx - 3, vy - 3, 6, 6);
        ctx.fillStyle = tr.mode === 'helicopter' ? '#fff3c4' : '#9be7e5';
        ctx.fillRect(vx - 2, vy - 2, 4, 4);
      } else {
        // Pip live marker
        const ptx = Math.round((this.playerX / TILE_SIZE) * scale);
        const pty = Math.round((this.playerY / TILE_SIZE) * scale);
        ctx.fillStyle = '#0b1220';
        ctx.fillRect(mx + ptx - 2, my + pty - 2, 4, 4);
        ctx.fillStyle = '#fff5cc';
        ctx.fillRect(mx + ptx - 1, my + pty - 1, 2, 2);
      }
    }
  }
}
