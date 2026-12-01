import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DialogueChoice,
  DialogueNode,
  Direction,
  GameMode,
  IslandId,
  MiniGameId,
  MiniGameResult,
  NearbyTarget,
  NpcId,
  SaveData,
  SubState,
  TransitMode,
  TransitProgressSnapshot,
  Vec2,
  WeaponId,
} from './game/types';
import {
  applyAcceptSideQuest,
  applyBuyWeapon,
  applyCompleteSideQuest,
  applyCrossLongBridge,
  applyCycleWeapon,
  applyDeliverLetter,
  applyEnemyDefeated,
  applyEquipWeapon,
  applyFinishCampaign,
  applyHealPlayer,
  applyMiniGameCompletion,
  applyNpcMet,
  applyPlayerDamage,
  applyQuestItemPickup,
  applyRelightLighthouse,
  applyShellPickup,
  applyTransitArrival,
  applyTransitDeparture,
  applyUpgradePurchase,
  applyVisitIsland,
  clearSave,
  countCollectedShards,
  countCompletedSideQuests,
  createDefaultSave,
  hasSavedProgress,
  loadSave,
  persistSave,
} from './game/storage';
import {
  buildDialogueForNpc,
  buildPedestalDialogue,
  buildSignpostDialogue,
} from './game/dialogueData';
import {
  GAME_TO_SHARD,
  ISLAND_BY_ID,
  LIGHTHOUSE_PEDESTAL,
  SHARD_META,
  SIDE_QUESTS,
  TILE_SIZE,
  TOTAL_SIDE_QUESTS,
  UPGRADE_CATALOG,
  WEAPONS,
} from './game/worldData';
import { OverworldEngine } from './game/OverworldEngine';
import { soundEngine } from './game/audio';
import { TitleOverlay } from './components/TitleOverlay';
import { GameHUD } from './components/GameHUD';
import { DialogueBox } from './components/DialogueBox';
import { JournalModal } from './components/JournalModal';
import { MiniGameModal } from './components/MiniGameModal';
import { TransitModal } from './components/TransitModal';
import { DeathModal, PauseModal, VictoryModal } from './components/StatusModal';

function checkAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1';
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<OverworldEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [hasSaveFlag, setHasSaveFlag] = useState<boolean>(() => hasSavedProgress());
  const [mode, setMode] = useState<GameMode>(() => (checkAutostart() ? 'playing' : 'title'));
  const [subState, setSubState] = useState<SubState>('explore');
  const [nearby, setNearby] = useState<NearbyTarget | null>(null);
  const [activeDialogue, setActiveDialogue] = useState<DialogueNode | null>(null);
  const [activeMiniGame, setActiveMiniGame] = useState<MiniGameId | null>(null);
  const [transitMode, setTransitMode] = useState<TransitMode>('boat');
  const [transitProgress, setTransitProgress] = useState<TransitProgressSnapshot | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [deathSummary, setDeathSummary] = useState<{
    slainBy: string;
    shardsFound: number;
    enemiesDefeated: number;
  }>({ slainBy: 'Eclipse Creature', shardsFound: 0, enemiesDefeated: 0 });

  const saveRef = useRef(save);
  const modeRef = useRef(mode);
  const subStateRef = useRef(subState);
  saveRef.current = save;
  modeRef.current = mode;
  subStateRef.current = subState;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  }, []);

  const updateAndPersist = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = updater(prev);
      saveRef.current = next;
      persistSave(next);
      setHasSaveFlag(true);
      return next;
    });
  }, []);

  useEffect(() => {
    document.body.dataset.state = mode;
    document.body.dataset.substate = subState;
  }, [mode, subState]);

  useEffect(() => {
    soundEngine.setMuted(save.muted);
  }, [save.muted]);

  useEffect(() => {
    engineRef.current?.syncState(mode, subState, save);
  }, [mode, subState, save]);

  const handleStartContinue = useCallback(() => {
    soundEngine.playUiClick();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    document.body.dataset.state = 'playing';
    setMode('playing');
    setSubState('explore');
    persistSave(saveRef.current);
    setHasSaveFlag(true);
  }, []);

  const handleStartNew = useCallback(() => {
    soundEngine.playUiClick();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    clearSave();
    const fresh = createDefaultSave();
    fresh.muted = saveRef.current.muted;
    persistSave(fresh);
    setSave(fresh);
    saveRef.current = fresh;
    setHasSaveFlag(true);
    engineRef.current?.resetWorldForNewCampaign(fresh);
    document.body.dataset.state = 'playing';
    setActiveDialogue(null);
    setActiveMiniGame(null);
    setTransitProgress(null);
    setSubState('explore');
    setMode('playing');
    showToast('New campaign started! Forge a weapon at Elder Orin before braving outer islands.');
  }, [showToast]);

  const handleToggleMute = useCallback(() => {
    updateAndPersist((prev) => ({ ...prev, muted: !prev.muted }));
  }, [updateAndPersist]);

  const handleTogglePause = useCallback(() => {
    setMode((curr) => {
      if (curr === 'playing') {
        const pos = engineRef.current?.getPlayerPosition();
        if (pos) {
          updateAndPersist((prev) => ({
            ...prev,
            playerX: pos.x,
            playerY: pos.y,
            playerFacing: pos.facing,
          }));
        }
        return 'paused';
      }
      if (curr === 'paused') return 'playing';
      return curr;
    });
  }, [updateAndPersist]);

  const handleToggleJournal = useCallback(() => {
    soundEngine.playUiClick();
    setSubState((curr) => (curr === 'journal' ? 'explore' : 'journal'));
  }, []);

  const handleOpenTransit = useCallback((m: TransitMode) => {
    soundEngine.playUiClick();
    setTransitMode(m);
    setActiveDialogue(null);
    setSubState('transit');
  }, []);

  const handleCycleWeapon = useCallback(() => {
    const next = applyCycleWeapon(saveRef.current);
    if (next.equippedWeapon && next.equippedWeapon !== saveRef.current.equippedWeapon) {
      soundEngine.playUiClick();
      persistSave(next);
      setSave(next);
      saveRef.current = next;
      showToast(`Equipped ${WEAPONS[next.equippedWeapon].name}`);
    } else if (!next.equippedWeapon) {
      showToast('No weapons unlocked yet! Forge the Coral Harpoon (4 Shells) at Elder Orin.');
    }
  }, [showToast]);

  const handleEquipWeapon = useCallback(
    (weaponId: WeaponId) => {
      const next = applyEquipWeapon(saveRef.current, weaponId);
      soundEngine.playUiClick();
      persistSave(next);
      setSave(next);
      saveRef.current = next;
      showToast(`Equipped ${WEAPONS[weaponId].name}`);
    },
    [showToast]
  );

  const handleTransitTravel = useCallback(
    (targetIslandId: IslandId, tMode: TransitMode) => {
      const fromIsland = saveRef.current.currentIsland;
      const dep = applyTransitDeparture(saveRef.current, targetIslandId, tMode);
      if (!dep.allowed) {
        showToast(dep.reason ?? 'Cannot travel there right now.');
        return;
      }
      persistSave(dep.next);
      setSave(dep.next);
      saveRef.current = dep.next;
      setHasSaveFlag(true);
      setSubState('traveling');
      engineRef.current?.startTransit(fromIsland, targetIslandId, tMode);
    },
    [showToast]
  );

  const handleTransitArrive = useCallback(
    (toIslandId: IslandId, tMode: TransitMode, landPos: Vec2) => {
      const next = applyTransitArrival(saveRef.current, toIslandId, landPos, tMode);
      persistSave(next);
      setSave(next);
      saveRef.current = next;
      setHasSaveFlag(true);
      setTransitProgress(null);
      setSubState('explore');
      const isl = ISLAND_BY_ID[toIslandId];
      showToast(
        tMode === 'helicopter'
          ? `Sky-Chopper touched down on ${isl.name}!`
          : `Harbor Ferry docked at ${isl.name}!`
      );
    },
    [showToast]
  );

  const handlePlayerHit = useCallback(
    (damage: number, enemyName: string) => {
      const curr = saveRef.current;
      const res = applyPlayerDamage(curr, damage);
      if (res.died) {
        // PERMADEATH: Wipe entire localStorage campaign immediately!
        setDeathSummary({
          slainBy: enemyName,
          shardsFound: countCollectedShards(curr),
          enemiesDefeated: curr.enemiesDefeated,
        });
        clearSave();
        setHasSaveFlag(false);
        setActiveDialogue(null);
        setActiveMiniGame(null);
        setSubState('explore');
        setMode('dead');
        document.body.dataset.state = 'dead';
        return;
      }
      persistSave(res.next);
      setSave(res.next);
      saveRef.current = res.next;
      showToast(`Hit by ${enemyName}! (${res.next.playerHearts}/${res.next.maxHearts} Hearts left!)`);
    },
    [showToast]
  );

  const handleEnemyDefeated = useCallback(
    (
      enemyId: string,
      enemyName: string,
      shellReward: number,
      isBoss: boolean,
      isArmored: boolean
    ) => {
      updateAndPersist((prev) => applyEnemyDefeated(prev, enemyId, shellReward, isArmored));
      showToast(
        isBoss
          ? `BOSS SLAIN: ${enemyName}! +${shellReward} Tide Shells!`
          : `Defeated ${enemyName}! +${shellReward} Tide Shells`
      );
    },
    [updateAndPersist, showToast]
  );

  const handleInteract = useCallback(
    (target: NearbyTarget) => {
      if (target.kind === 'npc') {
        const npcId = target.id as NpcId;
        let updated = applyNpcMet(saveRef.current, npcId);
        // Elder Orin restores Pip's hearts at Sundial Sanctuary
        if (npcId === 'orin' && updated.playerHearts < updated.maxHearts) {
          updated = applyHealPlayer(updated);
        }
        persistSave(updated);
        setSave(updated);
        saveRef.current = updated;
        setHasSaveFlag(true);
        setActiveDialogue(buildDialogueForNpc(npcId, updated, 'root'));
        setSubState('dialogue');
      } else if (target.kind === 'lighthouse') {
        setActiveDialogue(buildPedestalDialogue(saveRef.current));
        setSubState('dialogue');
      } else if (target.kind === 'signpost') {
        setActiveDialogue(buildSignpostDialogue());
        setSubState('dialogue');
      } else if (target.kind === 'ferry_dock') {
        handleOpenTransit('boat');
      } else if (target.kind === 'helipad') {
        handleOpenTransit('helicopter');
      }
    },
    [handleOpenTransit]
  );

  const callbacksRef = useRef({
    handleStartContinue,
    handleToggleMute,
    handleTogglePause,
    handleToggleJournal,
    handleInteract,
    handlePlayerHit,
    handleEnemyDefeated,
    handleCycleWeapon,
    handleOpenTransit,
    handleTransitArrive,
    updateAndPersist,
    showToast,
  });
  callbacksRef.current = {
    handleStartContinue,
    handleToggleMute,
    handleTogglePause,
    handleToggleJournal,
    handleInteract,
    handlePlayerHit,
    handleEnemyDefeated,
    handleCycleWeapon,
    handleOpenTransit,
    handleTransitArrive,
    updateAndPersist,
    showToast,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new OverworldEngine(canvas, saveRef.current, {
      onNearbyChange: (target) => setNearby(target),
      onShellPickup: (shellId) => {
        callbacksRef.current.updateAndPersist((prev) => applyShellPickup(prev, shellId));
        callbacksRef.current.showToast('+1 Tide Shell collected!');
      },
      onQuestItemPickup: (itemId, label) => {
        callbacksRef.current.updateAndPersist((prev) => applyQuestItemPickup(prev, itemId));
        callbacksRef.current.showToast(`Found ${label}!`);
      },
      onIslandVisit: (islandId) => {
        const wasNew = !saveRef.current.visitedIslands.includes(islandId);
        callbacksRef.current.updateAndPersist((prev) => applyVisitIsland(prev, islandId));
        if (wasNew) {
          callbacksRef.current.showToast(`Discovered ${ISLAND_BY_ID[islandId].name}!`);
        }
      },
      onCrossLongBridge: () => {
        if (!saveRef.current.crossedLongBridge) {
          callbacksRef.current.updateAndPersist((prev) => applyCrossLongBridge(prev));
          callbacksRef.current.showToast('Reached the midpoint of the 65-Tile Great Southern Causeway!');
        }
      },
      onInteract: (target) => callbacksRef.current.handleInteract(target),
      onPlayerHit: (dmg, enemyName) => callbacksRef.current.handlePlayerHit(dmg, enemyName),
      onEnemyDefeated: (id, name, shells, isBoss, isArmored) =>
        callbacksRef.current.handleEnemyDefeated(id, name, shells, isBoss, isArmored),
      onUnarmedAttempt: () =>
        callbacksRef.current.showToast(
          'Unarmed! Forge the Coral Harpoon (4 Shells) at Elder Orin or finish weapon quests.'
        ),
      onCycleWeapon: () => callbacksRef.current.handleCycleWeapon(),
      onOpenHeliCharter: () => callbacksRef.current.handleOpenTransit('helicopter'),
      onTransitProgress: (snap) => setTransitProgress(snap),
      onTransitArrive: (toId, tMode, landPos) =>
        callbacksRef.current.handleTransitArrive(toId, tMode, landPos),
      onPositionPersist: (x: number, y: number, facing: Direction, playTimeDelta: number) => {
        if (modeRef.current !== 'playing') return;
        callbacksRef.current.updateAndPersist((prev) => ({
          ...prev,
          playerX: x,
          playerY: y,
          playerFacing: facing,
          playTimeSeconds: prev.playTimeSeconds + playTimeDelta,
        }));
      },
      onTogglePause: () => callbacksRef.current.handleTogglePause(),
      onToggleJournal: () => callbacksRef.current.handleToggleJournal(),
      onToggleMute: () => callbacksRef.current.handleToggleMute(),
      onTitleStart: () => callbacksRef.current.handleStartContinue(),
    });

    engineRef.current = engine;
    engine.syncState(modeRef.current, subStateRef.current, saveRef.current);
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleSelectChoice = useCallback(
    (choice: DialogueChoice) => {
      if (choice.nextNodeId && activeDialogue) {
        setActiveDialogue(
          buildDialogueForNpc(activeDialogue.speakerId, saveRef.current, choice.nextNodeId)
        );
        return;
      }

      if (!choice.action || choice.action.type === 'close') {
        setActiveDialogue(null);
        setSubState('explore');
        return;
      }

      if (choice.action.type === 'open_transit') {
        handleOpenTransit(choice.action.mode);
        return;
      }

      if (choice.action.type === 'start_minigame') {
        setActiveDialogue(null);
        setActiveMiniGame(choice.action.miniGameId);
        setSubState('minigame');
        return;
      }

      if (choice.action.type === 'buy_weapon') {
        const wId = choice.action.weaponId;
        const result = applyBuyWeapon(saveRef.current, wId);
        if (result.purchased) {
          soundEngine.playShardFanfare();
          persistSave(result.next);
          setSave(result.next);
          saveRef.current = result.next;
          setHasSaveFlag(true);
          engineRef.current?.triggerCelebrationBurst(undefined, undefined, WEAPONS[wId].color);
          showToast(`Forged & Equipped ${WEAPONS[wId].name}! Press [F] to strike.`);
          setActiveDialogue(buildDialogueForNpc('orin', result.next, 'purchased'));
        }
        return;
      }

      if (choice.action.type === 'buy_upgrade') {
        const upgId = choice.action.upgradeId;
        const result = applyUpgradePurchase(saveRef.current, upgId);
        if (result.purchased) {
          soundEngine.playShardFanfare();
          persistSave(result.next);
          setSave(result.next);
          saveRef.current = result.next;
          setHasSaveFlag(true);
          engineRef.current?.triggerCelebrationBurst(undefined, undefined, '#7be3b5');
          const weaponBonus = result.unlockedWeapon
            ? ` + Unlocked ${WEAPONS[result.unlockedWeapon].name}!`
            : '';
          showToast(`Equipped ${UPGRADE_CATALOG[upgId].name}${weaponBonus}`);
          setActiveDialogue(buildDialogueForNpc('orin', result.next, 'purchased'));
        }
        return;
      }

      if (choice.action.type === 'accept_quest') {
        const questId = choice.action.questId;
        const next = applyAcceptSideQuest(saveRef.current, questId);
        soundEngine.playUiClick();
        persistSave(next);
        setSave(next);
        saveRef.current = next;
        setHasSaveFlag(true);
        showToast(`Side Quest Accepted: ${SIDE_QUESTS[questId].title}`);
        if (activeDialogue) {
          setActiveDialogue(
            buildDialogueForNpc(activeDialogue.speakerId, next, `quest_accepted_${questId}`)
          );
        }
        return;
      }

      if (choice.action.type === 'deliver_letter') {
        const npcId = choice.action.npcId;
        const next = applyDeliverLetter(saveRef.current, npcId);
        soundEngine.playHitPerfect();
        persistSave(next);
        setSave(next);
        saveRef.current = next;
        setHasSaveFlag(true);
        showToast(`Delivered Storm Letter (${next.deliveredLetterNpcIds.length}/3)!`);
        setActiveDialogue(buildDialogueForNpc(npcId, next, 'letter_delivered'));
        return;
      }

      if (choice.action.type === 'complete_quest') {
        const questId = choice.action.questId;
        const result = applyCompleteSideQuest(saveRef.current, questId);
        if (result.completed) {
          soundEngine.playShardFanfare();
          persistSave(result.next);
          setSave(result.next);
          saveRef.current = result.next;
          setHasSaveFlag(true);
          engineRef.current?.triggerCelebrationBurst(undefined, undefined, '#87e5e0');
          showToast(`Completed "${SIDE_QUESTS[questId].title}"! (${SIDE_QUESTS[questId].rewardNote})`);
          if (activeDialogue) {
            setActiveDialogue(
              buildDialogueForNpc(activeDialogue.speakerId, result.next, `quest_completed_${questId}`)
            );
          }
        }
        return;
      }

      if (choice.action.type === 'relight_lighthouse') {
        const res = applyRelightLighthouse(saveRef.current);
        if (res.relit) {
          soundEngine.playLighthouseRelight();
          engineRef.current?.triggerCelebrationBurst(
            LIGHTHOUSE_PEDESTAL.x * TILE_SIZE,
            LIGHTHOUSE_PEDESTAL.y * TILE_SIZE,
            '#fff3c4'
          );
          if (res.allQuestsComplete) {
            const fin = applyFinishCampaign(res.next);
            persistSave(fin.next);
            setSave(fin.next);
            saveRef.current = fin.next;
            setHasSaveFlag(true);
            setActiveDialogue(null);
            setSubState('explore');
            setMode('gameover');
          } else {
            // Lighthouse relit, but quests remain! Keep playing and let Elder Orin congratulate & guide!
            persistSave(res.next);
            setSave(res.next);
            saveRef.current = res.next;
            setHasSaveFlag(true);
            const remaining = TOTAL_SIDE_QUESTS - countCompletedSideQuests(res.next);
            showToast(
              `Great Lighthouse Relit! ${remaining} of ${TOTAL_SIDE_QUESTS} quests remain to finish the journey.`
            );
            setActiveDialogue(buildDialogueForNpc('orin', res.next, 'lighthouse_lit_more_quests'));
            setSubState('dialogue');
          }
        }
        return;
      }

      if (choice.action.type === 'finish_campaign') {
        const fin = applyFinishCampaign(saveRef.current);
        if (fin.finished) {
          soundEngine.playLighthouseRelight();
          persistSave(fin.next);
          setSave(fin.next);
          saveRef.current = fin.next;
          setHasSaveFlag(true);
          engineRef.current?.triggerCelebrationBurst(
            LIGHTHOUSE_PEDESTAL.x * TILE_SIZE,
            LIGHTHOUSE_PEDESTAL.y * TILE_SIZE,
            '#fff3c4'
          );
          setActiveDialogue(null);
          setSubState('explore');
          setMode('gameover');
        } else {
          setActiveDialogue(
            buildDialogueForNpc('orin', saveRef.current, 'lighthouse_lit_more_quests')
          );
          setSubState('dialogue');
        }
      }
    },
    [activeDialogue, handleOpenTransit, showToast]
  );

  const handleMiniGameComplete = useCallback(
    (res: MiniGameResult) => {
      const hadShard = saveRef.current.shards[res.shardId];
      updateAndPersist((prev) =>
        applyMiniGameCompletion(
          prev,
          res.miniGameId,
          res.shardId,
          res.won,
          res.score,
          res.shellsEarned
        )
      );
      if (res.won) {
        engineRef.current?.triggerCelebrationBurst(
          undefined,
          undefined,
          SHARD_META[res.shardId].color
        );
        if (!hadShard) {
          showToast(`Restored ${SHARD_META[res.shardId].name}! Weapon Sun-Attunement increased.`);
        } else {
          showToast(`+${res.shellsEarned} Tide Shells earned!`);
        }
      }
    },
    [updateAndPersist, showToast]
  );

  const handleExitMiniGame = useCallback(() => {
    setActiveMiniGame(null);
    setSubState('explore');
  }, []);

  const handleReturnTitle = useCallback(() => {
    const pos = engineRef.current?.getPlayerPosition();
    if (pos) {
      updateAndPersist((prev) => ({
        ...prev,
        playerX: pos.x,
        playerY: pos.y,
        playerFacing: pos.facing,
      }));
    }
    setActiveDialogue(null);
    setActiveMiniGame(null);
    setSubState('explore');
    setMode('title');
  }, [updateAndPersist]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0e1726]">
      <div className="fixed inset-0 z-0">
        <canvas
          ref={canvasRef}
          data-testid="harbor-canvas"
          className="w-full h-full block pixelated"
        />
      </div>

      {mode === 'title' && (
        <TitleOverlay
          hasSave={hasSaveFlag}
          savedPreview={save}
          onStartContinue={handleStartContinue}
          onStartNew={handleStartNew}
        />
      )}

      {mode === 'playing' && (subState === 'explore' || subState === 'traveling') && (
        <GameHUD
          save={save}
          nearby={subState === 'explore' ? nearby : null}
          toastMessage={toastMessage}
          transitProgress={transitProgress}
          onOpenJournal={handleToggleJournal}
          onOpenHeli={() => handleOpenTransit('helicopter')}
          onCycleWeapon={handleCycleWeapon}
          onAttackClick={() => engineRef.current?.triggerAttack()}
          onToggleMute={handleToggleMute}
          onOpenPause={handleTogglePause}
          onInteractClick={() => engineRef.current?.triggerInteract()}
          onVirtualMove={(dx, dy) => engineRef.current?.setVirtualMove(dx, dy)}
        />
      )}

      {mode === 'playing' && subState === 'dialogue' && activeDialogue && (
        <DialogueBox
          node={activeDialogue}
          playerShells={save.shells}
          onSelectChoice={handleSelectChoice}
          onClose={() => {
            setActiveDialogue(null);
            setSubState('explore');
          }}
        />
      )}

      {mode === 'playing' && subState === 'journal' && (
        <JournalModal
          save={save}
          onEquipWeapon={handleEquipWeapon}
          onClose={() => setSubState('explore')}
        />
      )}

      {mode === 'playing' && subState === 'transit' && (
        <TransitModal
          save={save}
          mode={transitMode}
          onChangeMode={setTransitMode}
          onTravel={handleTransitTravel}
          onClose={() => setSubState('explore')}
        />
      )}

      {mode === 'playing' && subState === 'minigame' && activeMiniGame && (
        <MiniGameModal
          miniGameId={activeMiniGame}
          hasCharm={save.upgrades.lantern_charm}
          alreadyHasShard={save.shards[GAME_TO_SHARD[activeMiniGame]]}
          bestScore={save.miniGameBestScores[activeMiniGame]}
          onComplete={handleMiniGameComplete}
          onExit={handleExitMiniGame}
        />
      )}

      {mode === 'paused' && (
        <PauseModal
          save={save}
          onResume={handleTogglePause}
          onReturnTitle={handleReturnTitle}
          onResetSave={handleStartNew}
        />
      )}

      {mode === 'dead' && (
        <DeathModal
          slainBy={deathSummary.slainBy}
          shardsFound={deathSummary.shardsFound}
          enemiesDefeated={deathSummary.enemiesDefeated}
          onRestartCampaign={handleStartNew}
        />
      )}

      {mode === 'gameover' && (
        <VictoryModal
          save={save}
          onContinueExploring={() => {
            setMode('playing');
            setSubState('explore');
          }}
          onStartNewJourney={handleStartNew}
        />
      )}
    </main>
  );
}
