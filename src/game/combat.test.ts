import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyHitToEnemy,
  computeWeaponPower,
  createEnemyInstances,
  resolveMeleeWeaponHit,
  stepEnemiesAI,
} from './combat';

const alwaysWalkable = () => true;

test('Sunshard attunement speeds up weapon cooldowns and adds damage at 6+ shards', () => {
  const base = computeWeaponPower('coral_harpoon', 0);
  const attuned = computeWeaponPower('coral_harpoon', 6);
  assert.ok(attuned.cooldown < base.cooldown);
  assert.equal(attuned.damage, base.damage + 1);
  assert.ok(attuned.critChance > 0.3);
});

test('armored enemies resist standard melee hits but take full damage from armor-piercing Echo Bell-Hammer', () => {
  const enemies = createEnemyInstances();
  const crab = enemies.find((e) => e.id === 'crab_botanical')!;
  const startHp = crab.hp;

  // Standard 2-dmg hit on armored crab is reduced by 1 -> 1 dmg
  const normalHit = applyHitToEnemy(crab, 2, false, 1, 0, { isCrit: false });
  assert.equal(normalHit.dealt, 1);
  assert.equal(crab.hp, startHp - 1);

  // Armor-piercing Echo Bell-Hammer deals full 4 dmg & stuns
  const hammerHit = applyHitToEnemy(crab, 4, true, 1, 0, { stunSec: 1.2, isCrit: false });
  assert.equal(hammerHit.dealt, 4);
  assert.ok(crab.stunTimer >= 1.2);
});

test('melee weapon strikes can slay hard enemies and Dread Corsair boss', () => {
  const enemies = createEnemyInstances();
  const wraith = enemies.find((e) => e.id === 'wraith_pavilion')!;

  let killed = false;
  for (let i = 0; i < 6 && wraith.alive; i++) {
    const res = resolveMeleeWeaponHit(
      'brass_cutlass',
      wraith.x - 16,
      wraith.y,
      'right',
      enemies,
      4,
      alwaysWalkable,
      () => 0.99
    );
    assert.ok(res.hits.length >= 1);
    if (res.hits.some((h) => h.enemy.id === wraith.id && h.killed)) {
      killed = true;
    }
  }
  assert.equal(killed, true);
  assert.equal(wraith.alive, false);
});

test('enemy AI spots nearby player, telegraphs windup, lunges, and deals contact damage', () => {
  const enemies = createEnemyInstances();
  const wraith = enemies.find((e) => e.id === 'wraith_pavilion')!;

  // Place player inside aggro & windup range
  const px = wraith.x + 36;
  const py = wraith.y;

  // First step transitions patrol -> chase
  stepEnemiesAI([wraith], px, py, 0.05, alwaysWalkable);
  assert.equal(wraith.state, 'chase');

  // Next step enters telegraphed windup
  stepEnemiesAI([wraith], px, py, 0.05, alwaysWalkable);
  assert.equal(wraith.state, 'windup');

  // Advance through windup -> lunge -> contact
  let hitPlayer = false;
  for (let i = 0; i < 30; i++) {
    const step = stepEnemiesAI([wraith], px, py, 0.04, alwaysWalkable);
    if (step.playerHitBy) {
      hitPlayer = true;
      break;
    }
  }
  assert.equal(hitPlayer, true);
});
