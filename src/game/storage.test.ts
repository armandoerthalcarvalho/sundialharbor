import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAcceptSideQuest,
  applyBuyWeapon,
  applyCompleteSideQuest,
  applyCrossLongBridge,
  applyDeliverLetter,
  applyEnemyDefeated,
  applyFinishCampaign,
  applyMiniGameCompletion,
  applyNpcMet,
  applyPlayerDamage,
  applyQuestItemPickup,
  applyRelightLighthouse,
  applyShellPickup,
  applyTransitArrival,
  applyTransitTravel,
  applyUpgradePurchase,
  applyVisitIsland,
  clearSave,
  countCollectedShards,
  countCompletedSideQuests,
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
import { buildDialogueForNpc } from './dialogueData';
import {
  FAR_ISOLATED_ISLAND_IDS,
  GAME_TO_SHARD,
  HELICOPTER_CHARTER_COST,
  ISLANDS,
  LORE_NPC_IDS,
  NPCS,
  SHARD_TO_GAME,
  SHELL_SPAWNS,
  SIDE_QUEST_ORDER,
  SIDE_QUESTS,
  TOTAL_ISLANDS,
  TOTAL_SHARDS,
  TOTAL_SIDE_QUESTS,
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

test('persistSave and loadSave round-trip v5 archipelago, weapons, transit, and quest progress', () => {
  const storage = makeMemoryStorage();
  assert.equal(hasSavedProgress(storage), false);

  let save = createDefaultSave(1000);
  save = applyShellPickup(save, 'shell_central_w');
  save = applyNpcMet(save, 'barnaby');
  save = applyMiniGameCompletion(save, 'fishing', 'tide', true, 420, 5);
  save = applyBuyWeapon(save, 'coral_harpoon').next;
  save = applyEnemyDefeated(save, 'crab_botanical', 4, true);
  save = applyCrossLongBridge(save);

  assert.equal(persistSave(save, storage), true);
  const loaded = loadSave(storage);
  assert.equal(loaded.version, SAVE_VERSION);
  assert.equal(loaded.weapons.coral_harpoon, true);
  assert.equal(loaded.equippedWeapon, 'coral_harpoon');
  assert.equal(loaded.enemiesDefeated, 1);
  assert.equal(loaded.armoredDefeated, 1);
  assert.equal(loaded.crossedLongBridge, true);

  clearSave(storage);
  assert.equal(hasSavedProgress(storage), false);
});

test('ferry boats (hub-and-spoke + free emergency rowboat) vs flexible expensive helicopter', () => {
  let save = createDefaultSave();
  save.shells = 2;

  const boatGo = applyTransitTravel(save, 'botanical', 'boat');
  assert.equal(boatGo.traveled, true);
  assert.equal(boatGo.cost, 2);
  assert.equal(boatGo.next.shells, 0);
  assert.equal(boatGo.next.boatTripsCompleted, 1);
  assert.equal(boatGo.next.currentIsland, 'botanical');
  assert.ok(boatGo.next.visitedIslands.includes('botanical'));

  const boatDirect = applyTransitTravel(boatGo.next, 'coral', 'boat');
  assert.equal(boatDirect.traveled, false);

  const rescue = applyTransitTravel(boatGo.next, 'central', 'boat');
  assert.equal(rescue.traveled, true);
  assert.equal(rescue.cost, 0);
  assert.equal(rescue.next.currentIsland, 'central');

  let heliSave = { ...boatGo.next, shells: 10 };
  assert.equal(applyTransitTravel(heliSave, 'stormwatch', 'helicopter').traveled, false);

  heliSave = { ...boatGo.next, shells: HELICOPTER_CHARTER_COST };
  const heliOk = applyTransitTravel(heliSave, 'stormwatch', 'helicopter');
  assert.equal(heliOk.traveled, true);
  assert.equal(heliOk.cost, HELICOPTER_CHARTER_COST);
  assert.equal(heliOk.next.heliTripsCompleted, 1);
  assert.equal(heliOk.next.currentIsland, 'stormwatch');
  assert.equal(heliOk.next.shells, 0);
});

test('20 unique diverse quests exist and every lore-only NPC has zero practical value', () => {
  assert.equal(TOTAL_SIDE_QUESTS, 20);
  assert.equal(SIDE_QUEST_ORDER.length, 20);
  const titles = new Set(SIDE_QUEST_ORDER.map((id) => SIDE_QUESTS[id].title));
  const categories = new Set(SIDE_QUEST_ORDER.map((id) => SIDE_QUESTS[id].category));
  assert.equal(titles.size, 20, 'All 20 quests must have unique titles');
  assert.ok(categories.size >= 14, `Expected high quest variety (got ${categories.size} categories)`);

  // Verify all 6 pure-lore NPCs have zero quests, shards, mini-games, or shop/reward actions
  const fresh = createDefaultSave();
  for (const loreId of LORE_NPC_IDS) {
    const def = NPCS.find((n) => n.id === loreId)!;
    assert.equal(def.isLoreOnly, true);
    assert.equal(def.shardId, undefined);
    assert.equal(def.miniGameId, undefined);
    const giverOfAny = SIDE_QUEST_ORDER.some((q) => SIDE_QUESTS[q].giverId === loreId);
    assert.equal(giverOfAny, false, `Lore NPC ${loreId} must not give any quests`);

    const root = buildDialogueForNpc(loreId, fresh, 'root');
    for (const c of root.choices) {
      assert.ok(
        !c.action || c.action.type === 'close',
        `Lore NPC ${loreId} must only greet/tell lore with no practical actions`
      );
    }
  }
});

test('diverse non-repetitive quests track pilgrimage, transit, heavy armor, folklore, beachcombing, and 16-island charting', () => {
  let save = createDefaultSave();
  for (const qId of SIDE_QUEST_ORDER) {
    save = applyAcceptSideQuest(save, qId);
  }

  // Long bridge pilgrimage
  assert.equal(isSideQuestReadyToTurnIn(save, 'long_bridge_walk'), false);
  save = applyCrossLongBridge(save);
  assert.equal(isSideQuestReadyToTurnIn(save, 'long_bridge_walk'), true);

  // Armored foes & Boss
  save = applyEnemyDefeated(save, 'crab_botanical', 4, true);
  save = applyEnemyDefeated(save, 'crab_tideforge', 4, true);
  assert.equal(isSideQuestReadyToTurnIn(save, 'iron_armored_bane'), false);
  save = applyEnemyDefeated(save, 'boss_dread_corsair', 10, true);
  assert.equal(isSideQuestReadyToTurnIn(save, 'iron_armored_bane'), true);
  assert.equal(isSideQuestReadyToTurnIn(save, 'eclipse_bounty'), true);
  assert.equal(isSideQuestReadyToTurnIn(save, 'corsair_hunt'), true);

  // Ferry & Helicopter voyages
  save = applyTransitArrival(save, 'anglers', { x: 100, y: 100 }, 'boat');
  save = applyTransitArrival(save, 'central', { x: 100, y: 100 }, 'boat');
  save = applyTransitArrival(save, 'coral', { x: 100, y: 100 }, 'boat');
  assert.equal(isSideQuestReadyToTurnIn(save, 'sea_voyager'), true);

  save = applyTransitArrival(save, 'mirage_keys', { x: 100, y: 100 }, 'helicopter');
  save = applyTransitArrival(save, 'eclipse_citadel', { x: 100, y: 100 }, 'helicopter');
  assert.equal(isSideQuestReadyToTurnIn(save, 'sky_ace'), true);

  // All 6 Far Reaches & All 16 Islands
  for (const farId of FAR_ISOLATED_ISLAND_IDS) {
    save = applyVisitIsland(save, farId);
  }
  assert.equal(isSideQuestReadyToTurnIn(save, 'far_reaches_scout'), true);
  for (const isl of ISLANDS) {
    save = applyVisitIsland(save, isl.id);
  }
  assert.equal(getSideQuestProgress(save, 'archipelago_chart'), TOTAL_ISLANDS);
  assert.equal(isSideQuestReadyToTurnIn(save, 'archipelago_chart'), true);

  // Folklore listener (4 lore NPCs) & Socialite (12 total NPCs)
  for (let i = 0; i < 4; i++) {
    save = applyNpcMet(save, LORE_NPC_IDS[i]);
  }
  assert.equal(isSideQuestReadyToTurnIn(save, 'folklore_listener'), true);
  for (let i = 0; i < 12; i++) {
    save = applyNpcMet(save, NPCS[i].id);
  }
  assert.equal(isSideQuestReadyToTurnIn(save, 'harbor_socialite'), true);

  // Beachcomber (18 wild shells)
  for (let i = 0; i < 18; i++) {
    save = applyShellPickup(save, SHELL_SPAWNS[i].id);
  }
  assert.equal(isSideQuestReadyToTurnIn(save, 'shell_forager'), true);

  // All 8 craft wins + 2500 cumulative score + 3 >= 400 high scores
  const allShards: ShardId[] = ['tide', 'brass', 'hearth', 'star', 'grove', 'forge', 'reef', 'echo'];
  for (const s of allShards) {
    save = applyMiniGameCompletion(save, SHARD_TO_GAME[s], s, true, 420, 2);
  }
  assert.equal(isSideQuestReadyToTurnIn(save, 'grandmaster_trial'), true);
  assert.equal(isSideQuestReadyToTurnIn(save, 'master_artisan'), true);
  assert.equal(isSideQuestReadyToTurnIn(save, 'ace_record_breaker'), true);

  // Upgrades & Armory
  save.shells = 50;
  save = applyUpgradePurchase(save, 'swift_sandals').next;
  save = applyUpgradePurchase(save, 'lantern_charm').next;
  assert.equal(isSideQuestReadyToTurnIn(save, 'sanctuary_outfitter'), true);
  save = applyBuyWeapon(save, 'coral_harpoon').next;
  save = applyDeliverLetter(save, 'barnaby');
  save = applyDeliverLetter(save, 'taro');
  save = applyDeliverLetter(save, 'kael');
  save = applyCompleteSideQuest(save, 'harbor_letters').next;
  assert.equal(isSideQuestReadyToTurnIn(save, 'armory_collector'), true);
});

test('True Ending Gate: relighting lighthouse without all 20 quests congratulates via Elder Orin and does NOT finish game until all 20 quests are done', () => {
  let save = createDefaultSave();
  const allShards: ShardId[] = ['tide', 'brass', 'hearth', 'star', 'grove', 'forge', 'reef', 'echo'];
  for (let i = 0; i < TOTAL_SHARDS - 1; i++) {
    const s = allShards[i];
    const g = SHARD_TO_GAME[s];
    assert.equal(GAME_TO_SHARD[g], s);
    save = applyMiniGameCompletion(save, g, s, true, 300, 2);
  }
  assert.equal(countCollectedShards(save), 7);
  assert.equal(applyRelightLighthouse(save).relit, false);

  // Collect 8th shard, still 0/20 quests completed
  save = applyMiniGameCompletion(save, 'chimes', 'echo', true, 500, 2);
  const relight = applyRelightLighthouse(save);
  assert.equal(relight.relit, true);
  assert.equal(relight.allQuestsComplete, false);
  assert.equal(relight.next.lighthouseLit, true);
  assert.equal(relight.next.campaignCompleted, false);

  // Attempting to finish campaign before all 20 quests MUST fail!
  const earlyFinish = applyFinishCampaign(relight.next);
  assert.equal(earlyFinish.finished, false);
  assert.equal(earlyFinish.remainingQuests, 20);

  // Elder Orin congratulates on lighthouse relight AND says more quests remain, WITHOUT offering finish_campaign
  const orinAfterRelight = buildDialogueForNpc('orin', relight.next, 'lighthouse_lit_more_quests');
  assert.match(orinAfterRelight.text, /Congratulations/i);
  assert.match(orinAfterRelight.text, /20 of 20 archipelago quests/i);

  const orinRoot = buildDialogueForNpc('orin', relight.next, 'root');
  assert.match(orinRoot.text, /Congratulations/i);
  assert.equal(
    orinRoot.choices.some((c) => c.action?.type === 'finish_campaign'),
    false,
    'Elder Orin must NOT offer finish_campaign while quests remain'
  );

  // Complete 19 of 20 quests -> STILL cannot finish!
  let almostDone = { ...relight.next, sideQuests: { ...relight.next.sideQuests } };
  for (let i = 0; i < TOTAL_SIDE_QUESTS - 1; i++) {
    almostDone.sideQuests[SIDE_QUEST_ORDER[i]] = 'completed';
  }
  assert.equal(countCompletedSideQuests(almostDone), 19);
  assert.equal(applyFinishCampaign(almostDone).finished, false);

  // Complete the 20th quest -> NOW returning to Elder Orin unlocks finish_campaign and completes the game!
  const allDone = {
    ...almostDone,
    sideQuests: { ...almostDone.sideQuests, [SIDE_QUEST_ORDER[TOTAL_SIDE_QUESTS - 1]]: 'completed' as const },
  };
  const orinTrueEnd = buildDialogueForNpc('orin', allDone, 'root');
  assert.equal(
    orinTrueEnd.choices.some((c) => c.action?.type === 'finish_campaign'),
    true,
    'Elder Orin MUST offer finish_campaign once Lighthouse is lit AND all 20 quests are done'
  );
  const fin = applyFinishCampaign(allDone);
  assert.equal(fin.finished, true);
  assert.equal(fin.next.campaignCompleted, true);
});

test('permadeath heart depletion and v2->v5 save migration preserve progress safely', () => {
  const storage = makeMemoryStorage();
  const save = createDefaultSave();
  persistSave(save, storage);

  const hit1 = applyPlayerDamage(save, 1);
  assert.equal(hit1.died, false);
  const hit2 = applyPlayerDamage(hit1.next, 2);
  assert.equal(hit2.died, true);
  clearSave(storage);
  assert.equal(hasSavedProgress(storage), false);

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
  assert.equal(loaded.weapons.gale_boots, true);
  assert.equal(loaded.currentIsland, 'central');
  assert.equal(loaded.playerHearts, 3);
  assert.equal(applyQuestItemPickup(loaded, 'lens_botanical').collectedQuestItemIds.length, 1);
});
