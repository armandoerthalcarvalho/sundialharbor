import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAcceptSideQuest,
  applyBuyWeapon,
  applyCompleteSideQuest,
  applyDeliverLetter,
  applyEnemyDefeated,
  applyMiniGameCompletion,
  applyNpcMet,
  applyPlayerDamage,
  applyQuestItemPickup,
  applyRelightLighthouse,
  applyShellPickup,
  applyTransitTravel,
  applyUpgradePurchase,
  applyVisitIsland,
  clearSave,
  countCollectedShards,
  createDefaultSave,
  getSideQuestProgress,
  hasSavedProgress,
  isSideQuestReadyToTurnIn,
  loadSave,
  persistSave,
  SAVE_STORAGE_KEY,
  SAVE_VERSION,
  StorageLike,
} from './storage';
import {
  GAME_TO_SHARD,
  HELICOPTER_CHARTER_COST,
  ISLANDS,
  SHARD_TO_GAME,
  TOTAL_SHARDS,
} from './worldData';
import { ShardId } from './types';

function makeMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

test('persistSave and loadSave round-trip v3 archipelago, weapons, and enemy progress', () => {
  const storage = makeMemoryStorage();
  assert.equal(hasSavedProgress(storage), false);

  let save = createDefaultSave(1000);
  save = applyShellPickup(save, 'shell_central_w');
  save = applyNpcMet(save, 'barnaby');
  save = applyMiniGameCompletion(save, 'fishing', 'tide', true, 420, 5);
  save = applyBuyWeapon(save, 'coral_harpoon').next;
  save = applyEnemyDefeated(save, 'wraith_pavilion', 3);

  assert.equal(persistSave(save, storage), true);
  const loaded = loadSave(storage);
  assert.equal(loaded.version, SAVE_VERSION);
  assert.equal(loaded.weapons.coral_harpoon, true);
  assert.equal(loaded.equippedWeapon, 'coral_harpoon');
  assert.equal(loaded.enemiesDefeated, 1);

  clearSave(storage);
  assert.equal(hasSavedProgress(storage), false);
});

test('ferry boats (hub-and-spoke + free emergency rowboat) vs flexible expensive helicopter', () => {
  let save = createDefaultSave();
  save.shells = 2;

  // Paid boat from Central -> Botanical (2 shells)
  const boatGo = applyTransitTravel(save, 'botanical', 'boat');
  assert.equal(boatGo.traveled, true);
  assert.equal(boatGo.cost, 2);
  assert.equal(boatGo.next.shells, 0);
  assert.equal(boatGo.next.currentIsland, 'botanical');
  assert.ok(boatGo.next.visitedIslands.includes('botanical'));

  // Cannot take boat directly from Botanical -> Coral Cay (outer-to-outer requires helicopter!)
  const boatDirect = applyTransitTravel(boatGo.next, 'coral', 'boat');
  assert.equal(boatDirect.traveled, false);

  // With 0 shells on outer island, Emergency Rowboat back to Sundial Isle is FREE (no softlock!)
  const rescue = applyTransitTravel(boatGo.next, 'central', 'boat');
  assert.equal(rescue.traveled, true);
  assert.equal(rescue.cost, 0);
  assert.equal(rescue.next.currentIsland, 'central');

  // Helicopter fails when < 12 shells, succeeds outer-to-outer with 12 shells!
  let heliSave = { ...boatGo.next, shells: 10 };
  assert.equal(applyTransitTravel(heliSave, 'stormwatch', 'helicopter').traveled, false);

  heliSave = { ...boatGo.next, shells: HELICOPTER_CHARTER_COST };
  const heliOk = applyTransitTravel(heliSave, 'stormwatch', 'helicopter');
  assert.equal(heliOk.traveled, true);
  assert.equal(heliOk.cost, HELICOPTER_CHARTER_COST);
  assert.equal(heliOk.next.currentIsland, 'stormwatch');
  assert.equal(heliOk.next.shells, 0);
});

test('every upgrade and relic/delivery quest unlocks its meaningful weapon', () => {
  let save = createDefaultSave();
  save.shells = 20;

  // Upgrades unlock Gale-Kick Boots & Solar Flare Rod
  const u1 = applyUpgradePurchase(save, 'swift_sandals');
  assert.equal(u1.purchased, true);
  assert.equal(u1.unlockedWeapon, 'gale_boots');
  assert.equal(u1.next.weapons.gale_boots, true);

  const u2 = applyUpgradePurchase(u1.next, 'lantern_charm');
  assert.equal(u2.purchased, true);
  assert.equal(u2.unlockedWeapon, 'solar_rod');
  assert.equal(u2.next.weapons.solar_rod, true);

  // Delivery quest unlocks Keeper's Brass Cutlass
  save = applyAcceptSideQuest(u2.next, 'harbor_letters');
  save = applyDeliverLetter(save, 'barnaby');
  save = applyDeliverLetter(save, 'taro');
  save = applyDeliverLetter(save, 'kael');
  const doneLetters = applyCompleteSideQuest(save, 'harbor_letters');
  assert.equal(doneLetters.completed, true);
  assert.equal(doneLetters.unlockedWeapon, 'brass_cutlass');
  assert.equal(doneLetters.next.weapons.brass_cutlass, true);
});

test('non-fetch side quests track combat, high-scores, 10-island voyage, and boss hunting', () => {
  let save = createDefaultSave();
  save = applyAcceptSideQuest(save, 'eclipse_bounty');
  save = applyAcceptSideQuest(save, 'grandmaster_trial');
  save = applyAcceptSideQuest(save, 'archipelago_chart');
  save = applyAcceptSideQuest(save, 'corsair_hunt');

  // Combat quest (3 enemies)
  save = applyEnemyDefeated(save, 'wraith_pavilion', 3);
  save = applyEnemyDefeated(save, 'wraith_clockwork', 3);
  assert.equal(isSideQuestReadyToTurnIn(save, 'eclipse_bounty'), false);
  save = applyEnemyDefeated(save, 'boss_dread_corsair', 10);
  assert.equal(isSideQuestReadyToTurnIn(save, 'eclipse_bounty'), true);
  assert.equal(isSideQuestReadyToTurnIn(save, 'corsair_hunt'), true);

  // High-score mastery quest (3 mini-games >= 400 pts)
  save = applyMiniGameCompletion(save, 'fishing', 'tide', true, 450, 3);
  save = applyMiniGameCompletion(save, 'clockwork', 'brass', true, 410, 3);
  assert.equal(getSideQuestProgress(save, 'grandmaster_trial'), 2);
  save = applyMiniGameCompletion(save, 'forge', 'forge', true, 520, 3);
  assert.equal(isSideQuestReadyToTurnIn(save, 'grandmaster_trial'), true);

  // 12-Island Cartographer quest
  for (const isl of ISLANDS) {
    save = applyVisitIsland(save, isl.id);
  }
  assert.equal(getSideQuestProgress(save, 'archipelago_chart'), 12);
  assert.equal(isSideQuestReadyToTurnIn(save, 'archipelago_chart'), true);
});

test('permadeath heart depletion triggers died=true and lighthouse requires 8 shards', () => {
  const storage = makeMemoryStorage();
  let save = createDefaultSave();
  persistSave(save, storage);

  const hit1 = applyPlayerDamage(save, 1);
  assert.equal(hit1.died, false);
  assert.equal(hit1.next.playerHearts, 2);

  // Dread Corsair deals 2 hearts -> fatal!
  const hit2 = applyPlayerDamage(hit1.next, 2);
  assert.equal(hit2.died, true);
  assert.equal(hit2.next.playerHearts, 0);
  clearSave(storage);
  assert.equal(hasSavedProgress(storage), false);

  // 8-shard lighthouse gate
  let lightSave = createDefaultSave();
  const allShards: ShardId[] = ['tide', 'brass', 'hearth', 'star', 'grove', 'forge', 'reef', 'echo'];
  for (let i = 0; i < TOTAL_SHARDS - 1; i++) {
    const s = allShards[i];
    const g = SHARD_TO_GAME[s];
    assert.equal(GAME_TO_SHARD[g], s);
    lightSave = applyMiniGameCompletion(lightSave, g, s, true, 300, 2);
  }
  assert.equal(countCollectedShards(lightSave), 7);
  assert.equal(applyRelightLighthouse(lightSave).relit, false);
  lightSave = applyMiniGameCompletion(lightSave, 'chimes', 'echo', true, 500, 2);
  assert.equal(applyRelightLighthouse(lightSave).relit, true);
});

test('v1/v2 saves migrate safely to v3 with intact progress', () => {
  const storage = makeMemoryStorage();
  storage.setItem(
    SAVE_STORAGE_KEY,
    JSON.stringify({
      version: 2,
      shells: 9,
      upgrades: { swift_sandals: true },
      collectedQuestItemIds: ['lens_botanical'],
    })
  );
  const loaded = loadSave(storage);
  assert.equal(loaded.version, SAVE_VERSION);
  assert.equal(loaded.shells, 9);
  assert.equal(loaded.weapons.gale_boots, true); // Auto-granted from swift_sandals!
  assert.equal(loaded.currentIsland, 'central');
  assert.equal(loaded.playerHearts, 3);
  assert.equal(applyQuestItemPickup(loaded, 'lens_botanical').collectedQuestItemIds.length, 1);
});
