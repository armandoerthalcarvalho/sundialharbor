import React, { useEffect, useState } from 'react';
import { MiniGameId, MiniGameResult } from '../game/types';
import { GAME_TO_SHARD, SHARD_META } from '../game/worldData';
import { FishingGame } from './minigames/FishingGame';
import { ClockworkGame } from './minigames/ClockworkGame';
import { BakeryGame } from './minigames/BakeryGame';
import { MeteorGame } from './minigames/MeteorGame';
import { GardenGame } from './minigames/GardenGame';
import { ForgeGame } from './minigames/ForgeGame';
import { ReefGame } from './minigames/ReefGame';
import { ChimesGame } from './minigames/ChimesGame';

interface MiniGameModalProps {
  miniGameId: MiniGameId;
  hasCharm: boolean;
  alreadyHasShard: boolean;
  bestScore: number;
  onComplete: (result: MiniGameResult) => void;
  onExit: () => void;
}

export const MiniGameModal: React.FC<MiniGameModalProps> = ({
  miniGameId,
  hasCharm,
  alreadyHasShard,
  bestScore,
  onComplete,
  onExit,
}) => {
  const [runKey, setRunKey] = useState(0);
  const [result, setResult] = useState<MiniGameResult | null>(null);
  const shardId = GAME_TO_SHARD[miniGameId];
  const meta = SHARD_META[shardId];

  useEffect(() => {
    if (!result) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onExit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [result, onExit]);

  const handleFinish = (res: MiniGameResult) => {
    setResult(res);
    onComplete(res);
  };

  const handleReplay = () => {
    setResult(null);
    setRunKey((k) => k + 1);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#070c16]/80 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label={meta.miniGameTitle}
    >
      <div className="pixel-panel w-full max-w-xl p-5 md:p-6">
        <div className="flex items-start justify-between gap-3 pb-3 mb-4 border-b border-[#2b3c57]">
          <div>
            <h2 className="font-pixel text-base md:text-lg font-bold text-[#fde08d]">
              {meta.miniGameTitle}
            </h2>
            <p className="text-xs text-[#b4c4d9] mt-0.5">
              Hosted by {meta.keeper} · Prize:{' '}
              {alreadyHasShard ? 'Tide Shells & High Score' : meta.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onExit}
            aria-label="Leave Mini-Game"
            className="pixel-btn px-3 py-1.5 text-xs bg-[#1e2f4a] hover:bg-[#2a4163] border-2 border-[#8a6c42] text-[#f4ead5] cursor-pointer shrink-0"
          >
            Leave [Esc]
          </button>
        </div>

        {result ? (
          <div className="py-4 text-center flex flex-col items-center gap-4">
            <div
              className={`font-pixel text-xl md:text-2xl font-bold ${
                result.won ? 'text-[#7be3b5]' : 'text-[#e88a74]'
              }`}
            >
              {result.won
                ? alreadyHasShard
                  ? 'CHALLENGE CLEARED!'
                  : `${meta.name.toUpperCase()} EARNED!`
                : 'SO CLOSE!'}
            </div>

            <p className="text-sm text-[#e6dbc5] max-w-md">{result.summary}</p>

            <div className="grid grid-cols-3 gap-3 w-full max-w-md pt-2">
              <div className="p-3 bg-[#0e1726] border border-[#2d405c]">
                <div className="text-[10px] font-pixel text-[#9cb0c9]">SCORE</div>
                <div className="text-lg font-pixel font-bold text-[#fde08d] font-mono-num mt-1">
                  {result.score}
                </div>
              </div>
              <div className="p-3 bg-[#0e1726] border border-[#2d405c]">
                <div className="text-[10px] font-pixel text-[#9cb0c9]">BEST</div>
                <div className="text-lg font-pixel font-bold text-[#f4ead5] font-mono-num mt-1">
                  {Math.max(bestScore, result.score)}
                </div>
              </div>
              <div className="p-3 bg-[#0e1726] border border-[#2d405c]">
                <div className="text-[10px] font-pixel text-[#9cb0c9]">SHELLS</div>
                <div className="text-lg font-pixel font-bold text-[#87e5e0] font-mono-num mt-1">
                  +{result.shellsEarned}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleReplay}
                className="pixel-btn px-5 py-2.5 text-xs md:text-sm font-bold bg-[#f5b041] hover:bg-[#ffc45e] text-[#0e1726] border-2 border-[#fff3c4] cursor-pointer"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={onExit}
                className="pixel-btn px-5 py-2.5 text-xs md:text-sm bg-[#1e2f4a] hover:bg-[#2a4163] text-[#f4ead5] border-2 border-[#8a6c42] cursor-pointer"
              >
                Return to Harbor
              </button>
            </div>
          </div>
        ) : (
          <div key={runKey}>
            {miniGameId === 'fishing' && (
              <FishingGame hasCharm={hasCharm} onFinish={handleFinish} onCancel={onExit} />
            )}
            {miniGameId === 'clockwork' && (
              <ClockworkGame hasCharm={hasCharm} onFinish={handleFinish} onCancel={onExit} />
            )}
            {miniGameId === 'bakery' && (
              <BakeryGame hasCharm={hasCharm} onFinish={handleFinish} onCancel={onExit} />
            )}
            {miniGameId === 'meteor' && (
              <MeteorGame hasCharm={hasCharm} onFinish={handleFinish} onCancel={onExit} />
            )}
            {miniGameId === 'garden' && (
              <GardenGame hasCharm={hasCharm} onFinish={handleFinish} onCancel={onExit} />
            )}
            {miniGameId === 'forge' && (
              <ForgeGame hasCharm={hasCharm} onFinish={handleFinish} onCancel={onExit} />
            )}
            {miniGameId === 'reef' && (
              <ReefGame hasCharm={hasCharm} onFinish={handleFinish} onCancel={onExit} />
            )}
            {miniGameId === 'chimes' && (
              <ChimesGame hasCharm={hasCharm} onFinish={handleFinish} onCancel={onExit} />
            )}
          </div>
        )}
      </div>
    </div>
  );
};
