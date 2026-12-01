import React, { useState } from 'react';
import { SaveData } from '../game/types';
import { TOTAL_ISLANDS, TOTAL_SHARDS, TOTAL_SIDE_QUESTS } from '../game/worldData';
import {
  countCollectedShards,
  countCompletedSideQuests,
  getTotalBestScore,
} from '../game/storage';

interface PauseModalProps {
  save: SaveData;
  onResume: () => void;
  onReturnTitle: () => void;
  onResetSave: () => void;
}

function formatDuration(sec: number): string {
  const total = Math.max(0, Math.floor(sec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  save,
  onResume,
  onReturnTitle,
  onResetSave,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const shards = countCollectedShards(save);
  const quests = countCompletedSideQuests(save);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070c16]/75 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Game Paused"
    >
      <div className="pixel-panel w-full max-w-md p-6 text-center">
        <h2 className="font-pixel text-xl font-bold text-[#fde08d]">PAUSED</h2>
        <p className="text-xs text-[#b8c7db] mt-1">
          Permadeath active: losing all 3 Hearts erases your campaign save!
        </p>

        <div className="grid grid-cols-4 gap-2 my-5">
          <div className="p-2 bg-[#0e1726] border border-[#2d405c]">
            <div className="text-[9px] font-pixel text-[#9cb0c9]">SHARDS</div>
            <div className="text-sm font-pixel font-bold text-[#fde08d] font-mono-num mt-1">
              {shards}/{TOTAL_SHARDS}
            </div>
          </div>
          <div className="p-2 bg-[#0e1726] border border-[#2d405c]">
            <div className="text-[9px] font-pixel text-[#9cb0c9]">QUESTS</div>
            <div className="text-sm font-pixel font-bold text-[#7be3b5] font-mono-num mt-1">
              {quests}/{TOTAL_SIDE_QUESTS}
            </div>
          </div>
          <div className="p-2 bg-[#0e1726] border border-[#2d405c]">
            <div className="text-[9px] font-pixel text-[#9cb0c9]">ISLANDS</div>
            <div className="text-sm font-pixel font-bold text-[#87e5e0] font-mono-num mt-1">
              {save.visitedIslands.length}/{TOTAL_ISLANDS}
            </div>
          </div>
          <div className="p-2 bg-[#0e1726] border border-[#2d405c]">
            <div className="text-[9px] font-pixel text-[#9cb0c9]">TIME</div>
            <div className="text-sm font-pixel font-bold text-[#f4ead5] font-mono-num mt-1">
              {formatDuration(save.playTimeSeconds)}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="pixel-btn w-full py-2.5 text-sm font-bold bg-[#f5b041] hover:bg-[#ffc45e] text-[#0e1726] border-2 border-[#fff3c4] cursor-pointer"
          >
            Resume Journey
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="pixel-btn w-full py-2.5 text-xs bg-[#1e2f4a] hover:bg-[#2a4163] text-[#f4ead5] border-2 border-[#8a6c42] cursor-pointer"
          >
            Save & Return to Title
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="pixel-btn w-full py-2 text-xs bg-[#261a24] hover:bg-[#3b222c] text-[#f0a396] border-2 border-[#753a3a] cursor-pointer mt-1"
            >
              Reset Saved Progress
            </button>
          ) : (
            <div className="p-3 bg-[#24141c] border-2 border-[#c44b3b] mt-1">
              <p className="text-xs text-[#f7d4ce] mb-2">
                Erase all local save data and start fresh?
              </p>
              <div className="flex gap-2 justify-center">
                <button
                  type="button"
                  onClick={onResetSave}
                  className="pixel-btn px-3 py-1.5 text-xs bg-[#c44b3b] hover:bg-[#db5c4b] text-white border border-[#ffaba0] cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="pixel-btn px-3 py-1.5 text-xs bg-[#1e2f4a] text-[#f4ead5] border border-[#617899] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface DeathModalProps {
  slainBy: string;
  shardsFound: number;
  enemiesDefeated: number;
  onRestartCampaign: () => void;
}

export const DeathModal: React.FC<DeathModalProps> = ({
  slainBy,
  shardsFound,
  enemiesDefeated,
  onRestartCampaign,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#17060b]/88 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Campaign Lost"
    >
      <div className="pixel-panel w-full max-w-md p-6 md:p-7 text-center border-[#ef4444]">
        <div className="font-pixel text-xs text-[#ff6b81] tracking-widest mb-1">
          PERMADEATH · SAVE WIPED
        </div>
        <h2 className="font-pixel text-2xl font-bold text-[#ffe0e6]">
          YOU PERISHED
        </h2>
        <p className="text-sm text-[#e6c5cc] mt-2 leading-relaxed">
          Struck down by <strong className="text-[#fff3c4]">{slainBy}</strong>. The eclipse claimed
          your lantern and your entire campaign save has been erased.
        </p>

        <div className="grid grid-cols-2 gap-3 my-5">
          <div className="p-2.5 bg-[#120911] border border-[#5e2330]">
            <div className="text-[10px] font-pixel text-[#c9939e]">SUNSHARDS LOST</div>
            <div className="text-base font-pixel font-bold text-[#fde08d] font-mono-num mt-1">
              {shardsFound}/{TOTAL_SHARDS}
            </div>
          </div>
          <div className="p-2.5 bg-[#120911] border border-[#5e2330]">
            <div className="text-[10px] font-pixel text-[#c9939e]">FOES SLAIN</div>
            <div className="text-base font-pixel font-bold text-[#ff8799] font-mono-num mt-1">
              {enemiesDefeated}
            </div>
          </div>
        </div>

        <button
          type="button"
          data-start="true"
          onClick={onRestartCampaign}
          className="pixel-btn w-full py-3 text-sm font-bold bg-[#ef4444] hover:bg-[#ff5e5e] text-white border-2 border-[#ffc2c2] cursor-pointer"
        >
          Restart Whole Campaign
        </button>
      </div>
    </div>
  );
};

interface VictoryModalProps {
  save: SaveData;
  onContinueExploring: () => void;
  onStartNewJourney: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  save,
  onContinueExploring,
  onStartNewJourney,
}) => {
  const totalScore = getTotalBestScore(save);
  const quests = countCompletedSideQuests(save);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070c16]/75 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Sundial Harbor Restored"
    >
      <div className="pixel-panel w-full max-w-lg p-6 md:p-7 text-center">
        <div className="font-pixel text-xs text-[#f5b041] tracking-widest mb-1">
          GRAND KEEPER OF ALL {TOTAL_ISLANDS} ISLANDS
        </div>
        <h2 className="font-pixel text-xl md:text-2xl font-bold text-[#fff3c4]">
          SUNDIAL HARBOR RESTORED!
        </h2>
        <p className="text-sm text-[#dce5f2] mt-2 leading-relaxed">
          All {TOTAL_SHARDS} Sunshards blaze inside the Great Tide Lantern AND every single one of
          the {TOTAL_SIDE_QUESTS} archipelago quests is complete. Elder Orin crowns you Legend of the
          Dawn!
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 my-6">
          <div className="p-2.5 bg-[#0e1726] border border-[#2d405c]">
            <div className="text-[9px] font-pixel text-[#9cb0c9]">SUNSHARDS</div>
            <div className="text-base font-pixel font-bold text-[#7be3b5] font-mono-num mt-1">
              {TOTAL_SHARDS}/{TOTAL_SHARDS}
            </div>
          </div>
          <div className="p-2.5 bg-[#0e1726] border border-[#2d405c]">
            <div className="text-[9px] font-pixel text-[#9cb0c9]">SIDE QUESTS</div>
            <div className="text-base font-pixel font-bold text-[#87e5e0] font-mono-num mt-1">
              {quests}/{TOTAL_SIDE_QUESTS}
            </div>
          </div>
          <div className="p-2.5 bg-[#0e1726] border border-[#2d405c]">
            <div className="text-[9px] font-pixel text-[#9cb0c9]">FOES SLAIN</div>
            <div className="text-base font-pixel font-bold text-[#ff8799] font-mono-num mt-1">
              {save.enemiesDefeated}
            </div>
          </div>
          <div className="p-2.5 bg-[#0e1726] border border-[#2d405c]">
            <div className="text-[9px] font-pixel text-[#9cb0c9]">TOTAL BEST</div>
            <div className="text-base font-pixel font-bold text-[#fde08d] font-mono-num mt-1">
              {totalScore}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onContinueExploring}
            className="pixel-btn px-6 py-2.5 text-sm font-bold bg-[#f5b041] hover:bg-[#ffc45e] text-[#0e1726] border-2 border-[#fff3c4] cursor-pointer"
          >
            Keep Exploring Archipelago
          </button>
          <button
            type="button"
            onClick={onStartNewJourney}
            className="pixel-btn px-5 py-2.5 text-xs bg-[#1e2f4a] hover:bg-[#2a4163] text-[#f4ead5] border-2 border-[#8a6c42] cursor-pointer"
          >
            Play New Campaign
          </button>
        </div>
      </div>
    </div>
  );
};
