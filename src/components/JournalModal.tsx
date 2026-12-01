import React, { useEffect, useState } from 'react';
import { SaveData, WeaponId } from '../game/types';
import {
  ISLANDS,
  LETTER_RECIPIENTS,
  NPCS,
  SHARD_META,
  SHARD_ORDER,
  SHARD_TO_GAME,
  SIDE_QUEST_ORDER,
  SIDE_QUESTS,
  TOTAL_ISLANDS,
  TOTAL_SHARDS,
  TOTAL_SIDE_QUESTS,
  WEAPON_ORDER,
  WEAPONS,
} from '../game/worldData';
import {
  countCollectedShards,
  countCompletedSideQuests,
  getSideQuestProgress,
  getUnlockedWeapons,
  isSideQuestReadyToTurnIn,
} from '../game/storage';
import { computeWeaponPower } from '../game/combat';

interface JournalModalProps {
  save: SaveData;
  onEquipWeapon: (weaponId: WeaponId) => void;
  onClose: () => void;
}

type JournalTab = 'shards' | 'quests' | 'armory' | 'islands';
type QuestFilter = 'all' | 'active' | 'available' | 'completed';

export const JournalModal: React.FC<JournalModalProps> = ({ save, onEquipWeapon, onClose }) => {
  const [tab, setTab] = useState<JournalTab>('shards');
  const [questFilter, setQuestFilter] = useState<QuestFilter>('all');
  const shardCount = countCollectedShards(save);
  const completedQuests = countCompletedSideQuests(save);
  const remainingQuests = Math.max(0, TOTAL_SIDE_QUESTS - completedQuests);
  const unlockedWeapons = getUnlockedWeapons(save);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'j') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#070c16]/78 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Harbor Keeper Journal"
    >
      <div className="pixel-panel w-full max-w-3xl max-h-[88vh] flex flex-col p-5 md:p-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#2b3c57]">
          <div>
            <h2 className="font-pixel text-lg md:text-xl font-bold text-[#fde08d]">
              Archipelago Keeper’s Log
            </h2>
            <p className="text-xs md:text-sm text-[#c4d1e3] mt-1">
              {save.campaignCompleted
                ? `True Ending achieved! All ${TOTAL_SHARDS} Sunshards & all ${TOTAL_SIDE_QUESTS} quests completed across ${TOTAL_ISLANDS} islands!`
                : save.lighthouseLit && remainingQuests === 0
                ? `Lighthouse lit & all ${TOTAL_SIDE_QUESTS} quests complete! Return to Elder Orin on Sundial Isle to finish the campaign!`
                : save.lighthouseLit
                ? `Great Lighthouse lit across all ${TOTAL_ISLANDS} islands! Solve the remaining ${remainingQuests} of ${TOTAL_SIDE_QUESTS} quests and return to Elder Orin to finish.`
                : shardCount === TOTAL_SHARDS
                ? `All ${TOTAL_SHARDS} Sunshards recovered! Return to Sundial Isle Pedestal (and complete all ${TOTAL_SIDE_QUESTS} quests for the True Ending).`
                : `Recover all ${TOTAL_SHARDS} Sunshards (${shardCount}/${TOTAL_SHARDS}) & solve all ${TOTAL_SIDE_QUESTS} quests (${completedQuests}/${TOTAL_SIDE_QUESTS}) across ${TOTAL_ISLANDS} islands.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Journal"
            className="pixel-btn px-3 py-1.5 text-xs bg-[#1e2f4a] hover:bg-[#2a4163] border-2 border-[#8a6c42] text-[#f4ead5] cursor-pointer shrink-0"
          >
            Close [Esc]
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex flex-wrap gap-2 mt-3 pb-3 border-b border-[#21314a]" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'shards'}
            onClick={() => setTab('shards')}
            className={`pixel-btn px-3 py-1.5 text-xs font-pixel cursor-pointer border-2 ${
              tab === 'shards'
                ? 'bg-[#f5b041] text-[#0e1726] border-[#fff3c4] font-bold'
                : 'bg-[#152236] hover:bg-[#1e314d] text-[#d5e0ef] border-[#3d5475]'
            }`}
          >
            Sunshards ({shardCount}/{TOTAL_SHARDS})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'quests'}
            onClick={() => setTab('quests')}
            className={`pixel-btn px-3 py-1.5 text-xs font-pixel cursor-pointer border-2 ${
              tab === 'quests'
                ? 'bg-[#f5b041] text-[#0e1726] border-[#fff3c4] font-bold'
                : 'bg-[#152236] hover:bg-[#1e314d] text-[#d5e0ef] border-[#3d5475]'
            }`}
          >
            Side Quests ({completedQuests}/{TOTAL_SIDE_QUESTS})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'armory'}
            onClick={() => setTab('armory')}
            className={`pixel-btn px-3 py-1.5 text-xs font-pixel cursor-pointer border-2 ${
              tab === 'armory'
                ? 'bg-[#f5b041] text-[#0e1726] border-[#fff3c4] font-bold'
                : 'bg-[#152236] hover:bg-[#1e314d] text-[#d5e0ef] border-[#3d5475]'
            }`}
          >
            Armory ({unlockedWeapons.length}/{WEAPON_ORDER.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'islands'}
            onClick={() => setTab('islands')}
            className={`pixel-btn px-3 py-1.5 text-xs font-pixel cursor-pointer border-2 ${
              tab === 'islands'
                ? 'bg-[#f5b041] text-[#0e1726] border-[#fff3c4] font-bold'
                : 'bg-[#152236] hover:bg-[#1e314d] text-[#d5e0ef] border-[#3d5475]'
            }`}
          >
            {TOTAL_ISLANDS} Islands ({save.visitedIslands.length}/{TOTAL_ISLANDS})
          </button>
        </div>

        {/* Tab Content */}
        <div className="mt-4 overflow-y-auto pr-1 flex-1">
          {tab === 'shards' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SHARD_ORDER.map((shardId) => {
                const meta = SHARD_META[shardId];
                const collected = save.shards[shardId];
                const gameId = SHARD_TO_GAME[shardId];
                const best = save.miniGameBestScores[gameId];

                return (
                  <div
                    key={shardId}
                    className={`p-3 bg-[#101a2b] border flex flex-col justify-between gap-1.5 ${
                      collected ? 'border-[#4f9e7e]' : 'border-[#2d405c]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <svg width="12" height="16" viewBox="0 0 10 14" aria-hidden="true" className="shrink-0">
                          <polygon
                            points="5,0 10,6 5,14 0,6"
                            fill={collected ? meta.color : '#22334d'}
                            stroke={collected ? '#fff3c4' : '#4a6080'}
                            strokeWidth="1"
                          />
                        </svg>
                        <span className="font-pixel text-xs font-bold text-[#f7ecd4] truncate">
                          {meta.name}
                        </span>
                      </div>
                      <span
                        className={`text-[11px] font-semibold shrink-0 ${
                          collected ? 'text-[#7be3b5]' : 'text-[#9ab0cc]'
                        }`}
                      >
                        {collected ? 'Restored' : 'Missing'}
                      </span>
                    </div>
                    <div className="text-xs text-[#b8c7db]">
                      {meta.keeper} · {meta.location}
                    </div>
                    <div className="text-xs text-[#8ea3bf] flex items-center justify-between pt-1 border-t border-[#1e2d45]">
                      <span>{meta.miniGameTitle}</span>
                      <span className="font-mono-num text-[#fde08d]">Best: {best} pts</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'quests' && (
            <div className="space-y-3">
              {/* Filter bar for 20 quests */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1e2d45]">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['all', `All (${TOTAL_SIDE_QUESTS})`],
                      ['active', 'Active / Ready'],
                      ['available', 'Available'],
                      ['completed', `Completed (${completedQuests})`],
                    ] as [QuestFilter, string][]
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setQuestFilter(key)}
                      className={`px-2.5 py-1 text-[11px] font-pixel border cursor-pointer ${
                        questFilter === key
                          ? 'bg-[#2a4163] text-[#fde08d] border-[#d4a65a] font-bold'
                          : 'bg-[#0f1929] text-[#9cb0c9] border-[#293c57] hover:bg-[#182840]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-[#9cb0c9] font-mono-num">
                  True Ending: {completedQuests}/{TOTAL_SIDE_QUESTS} Quests
                </span>
              </div>

              {SIDE_QUEST_ORDER.filter((questId) => {
                const st = save.sideQuests[questId];
                if (questFilter === 'all') return true;
                return st === questFilter;
              }).map((questId) => {
                const quest = SIDE_QUESTS[questId];
                const status = save.sideQuests[questId];
                const giver = NPCS.find((n) => n.id === quest.giverId);
                const prog = getSideQuestProgress(save, questId);
                const ready = isSideQuestReadyToTurnIn(save, questId);
                const pct = Math.min(100, Math.round((prog / quest.targetCount) * 100));

                let statusLabel = `Available · Talk to ${giver?.name ?? quest.giverId}`;
                let statusColor = 'text-[#9cb0c9]';
                if (status === 'completed') {
                  statusLabel = 'Completed';
                  statusColor = 'text-[#7be3b5]';
                } else if (ready) {
                  statusLabel = `Ready to Turn In · Return to ${giver?.name ?? quest.giverId}`;
                  statusColor = 'text-[#fde08d]';
                } else if (status === 'active') {
                  statusLabel = `In Progress (${prog}/${quest.targetCount})`;
                  statusColor = 'text-[#87e5e0]';
                }

                return (
                  <div
                    key={questId}
                    className={`p-3.5 bg-[#101a2b] border ${
                      status === 'completed'
                        ? 'border-[#4f9e7e]'
                        : ready
                        ? 'border-[#d4a65a]'
                        : 'border-[#2d405c]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-pixel text-xs font-bold text-[#f7ecd4]">
                        {quest.title}
                      </span>
                      <span className={`text-xs font-semibold font-mono-num ${statusColor}`}>
                        {statusLabel}
                      </span>
                    </div>
                    <div className="text-xs text-[#b8c7db] mt-1">
                      <span className="text-[#d4a65a] font-semibold">{quest.category}</span> ·
                      Giver: {giver?.name ?? quest.giverId} · {giver?.landmark ?? 'Archipelago'}
                    </div>
                    <p className="text-xs text-[#d6e0ee] mt-1.5 leading-relaxed">{quest.summary}</p>

                    {questId === 'harbor_letters' && status === 'active' && (
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                        {LETTER_RECIPIENTS.map((recId) => {
                          const recNpc = NPCS.find((n) => n.id === recId);
                          const delivered = save.deliveredLetterNpcIds.includes(recId);
                          return (
                            <span
                              key={recId}
                              className={delivered ? 'text-[#7be3b5]' : 'text-[#9cb0c9]'}
                            >
                              {delivered ? '✓' : '○'} {recNpc?.name ?? recId}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    <div className="mt-2.5 flex items-center justify-between gap-3 pt-2 border-t border-[#1e2d45]">
                      <div className="flex-1 max-w-[180px]">
                        <div className="h-2 bg-[#09101c] border border-[#2d405c] overflow-hidden">
                          <div
                            className="h-full"
                            style={{
                              width: `${status === 'completed' ? 100 : pct}%`,
                              backgroundColor:
                                status === 'completed'
                                  ? '#7be3b5'
                                  : ready
                                  ? '#f5b041'
                                  : '#5fd4cc',
                            }}
                          />
                        </div>
                      </div>
                      <span className="text-xs text-[#fde08d]">Reward: {quest.rewardNote}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'armory' && (
            <div className="space-y-3">
              <div className="p-3 bg-[#101a2b] border border-[#3d5475] text-xs text-[#dce6f5] flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong className="text-[#fde08d]">Sunshard Attunement:</strong> Every Sunshard
                  grants +4% attack speed &amp; +6% Sun-Crit ({shardCount * 4}% haste ·{' '}
                  {Math.min(48, shardCount * 6)}% crit).
                </span>
                <span className="font-mono-num text-[#ff8799]">
                  Foes Slain: {save.enemiesDefeated}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {WEAPON_ORDER.map((wId) => {
                  const def = WEAPONS[wId];
                  const unlocked = save.weapons[wId];
                  const equipped = save.equippedWeapon === wId;
                  const power = computeWeaponPower(wId, shardCount);

                  return (
                    <div
                      key={wId}
                      className={`p-3 bg-[#101a2b] border flex flex-col justify-between gap-2 ${
                        equipped
                          ? 'border-[#f5b041]'
                          : unlocked
                          ? 'border-[#4f9e7e]'
                          : 'border-[#2d405c]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="font-pixel text-xs font-bold"
                            style={{ color: unlocked ? def.color : '#8b9cb5' }}
                          >
                            {def.name}
                          </span>
                          <span className="text-[11px] font-mono-num text-[#c4d1e3]">
                            DMG {power.damage} · {power.cooldown}s
                          </span>
                        </div>
                        <div className="text-[11px] text-[#9cb0c9] mt-0.5">
                          Forged from: <strong className="text-[#e6dbc5]">{def.sourceItem}</strong>
                        </div>
                        <p className="text-xs text-[#c7d4e6] mt-1.5 leading-snug">
                          {unlocked ? def.description : def.howToUnlock}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1e2d45]">
                        <span className="text-[10px] font-pixel text-[#8ea3bf] uppercase">
                          {def.armorPiercing
                            ? 'Armor-Piercing'
                            : def.stunSec
                            ? 'Stun Slam'
                            : def.slowSec
                            ? 'Slowing Cleave'
                            : def.style}
                        </span>
                        {unlocked ? (
                          <button
                            type="button"
                            onClick={() => onEquipWeapon(wId)}
                            disabled={equipped}
                            className={`pixel-btn px-3 py-1 text-[11px] font-pixel border ${
                              equipped
                                ? 'bg-[#1c332b] text-[#7be3b5] border-[#4f9e7e] cursor-default'
                                : 'bg-[#f5b041] hover:bg-[#ffc45e] text-[#0e1726] border-[#fff3c4] font-bold cursor-pointer'
                            }`}
                          >
                            {equipped ? 'Equipped' : 'Equip'}
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#7a8ca6]">Locked</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'islands' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ISLANDS.map((isl) => {
                const visited = save.visitedIslands.includes(isl.id);
                const here = save.currentIsland === isl.id;
                return (
                  <div
                    key={isl.id}
                    className={`p-3 bg-[#101a2b] border ${
                      here ? 'border-[#f5b041]' : visited ? 'border-[#3d635c]' : 'border-[#2d405c]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-pixel text-xs font-bold text-[#f7ecd4]">
                        {isl.name}
                      </span>
                      <span className="text-[11px] font-semibold text-[#87e5e0]">
                        {here ? 'Here' : visited ? 'Visited' : 'Unvisited'}
                      </span>
                    </div>
                    <div className="text-xs text-[#b8c7db] mt-1">{isl.subtitle}</div>
                    <div className="text-[11px] text-[#8ea3bf] flex items-center justify-between mt-1.5 pt-1 border-t border-[#1e2d45]">
                      <span>
                        {isl.isCentral
                          ? 'Central Hub'
                          : isl.linkedBridgeNote
                          ? `${isl.linkedBridgeNote} · Ferry: ${isl.boatCost}`
                          : isl.isFarIsolated
                          ? `Far Isolated Reach · Ferry: ${isl.boatCost} · Heli: 12`
                          : isl.hasBridge
                          ? 'Free Bridge'
                          : `Ferry: ${isl.boatCost} Shells · Heli: 12`}
                      </span>
                      <span>Danger: {isl.danger}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
