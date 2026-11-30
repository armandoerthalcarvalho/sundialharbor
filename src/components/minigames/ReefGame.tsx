import React, { useEffect, useRef, useState } from 'react';
import {
  clearReefMismatch,
  createReefState,
  flipReefCard,
  REEF_RUNES,
  ReefRune,
  ReefState,
} from '../../game/minigameLogic';
import { soundEngine } from '../../game/audio';
import { MiniGameResult } from '../../game/types';

interface ReefGameProps {
  hasCharm: boolean;
  onFinish: (result: MiniGameResult) => void;
  onCancel: () => void;
}

function renderRuneSvg(rune: ReefRune) {
  switch (rune) {
    case 'anchor':
      return (
        <svg viewBox="0 0 24 24" className="w-8 h-8" aria-hidden="true">
          <circle cx="12" cy="6" r="2.5" fill="none" stroke="#9be7e5" strokeWidth="2" />
          <path d="M12 8.5 V19 M7 11 H17 M6 15 C6 19 18 19 18 15" fill="none" stroke="#9be7e5" strokeWidth="2.5" />
        </svg>
      );
    case 'compass':
      return (
        <svg viewBox="0 0 24 24" className="w-8 h-8" aria-hidden="true">
          <circle cx="12" cy="12" r="8" fill="none" stroke="#f5b041" strokeWidth="2" />
          <polygon points="12,5 15,12 12,19 9,12" fill="#fde08d" />
        </svg>
      );
    case 'whale':
      return (
        <svg viewBox="0 0 24 24" className="w-8 h-8" aria-hidden="true">
          <rect x="4" y="10" width="12" height="7" rx="3" fill="#4ea8de" />
          <polygon points="16,13 21,9 21,17" fill="#7cd4f5" />
          <rect x="7" y="12" width="2" height="2" fill="#0d1522" />
        </svg>
      );
    case 'shell':
      return (
        <svg viewBox="0 0 24 24" className="w-8 h-8" aria-hidden="true">
          <circle cx="12" cy="12" r="7" fill="#5bc0be" />
          <path d="M12 7 C15 7 16 11 13 14 C10 16 8 13 10 11" fill="none" stroke="#ffffff" strokeWidth="2" />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 24 24" className="w-8 h-8" aria-hidden="true">
          <polygon points="12,3 14.5,9.5 21,12 14.5,14.5 12,21 9.5,14.5 3,12 9.5,9.5" fill="#d4b8ff" />
        </svg>
      );
    case 'lantern':
      return (
        <svg viewBox="0 0 24 24" className="w-8 h-8" aria-hidden="true">
          <rect x="7" y="6" width="10" height="12" fill="#f5b041" stroke="#0d1522" strokeWidth="2" />
          <rect x="9" y="8" width="6" height="8" fill="#fff5cc" />
          <rect x="9" y="3" width="6" height="3" fill="#8a6c42" />
        </svg>
      );
  }
}

export const ReefGame: React.FC<ReefGameProps> = ({ hasCharm, onFinish, onCancel }) => {
  const [state, setState] = useState<ReefState>(() => createReefState(hasCharm));
  const finishedRef = useRef(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  useEffect(() => {
    if ((state.status === 'won' || state.status === 'lost') && !finishedRef.current) {
      finishedRef.current = true;
      if (state.status === 'won') soundEngine.playShardFanfare();
      else soundEngine.playMiss();
      const t = window.setTimeout(() => {
        onFinish({
          miniGameId: 'reef',
          shardId: 'reef',
          won: state.status === 'won',
          score: state.score,
          shellsEarned: state.status === 'won' ? 3 : Math.floor(state.pairsFound / 2),
          summary:
            state.status === 'won'
              ? `Charted all ${REEF_RUNES.length} submerged nautical pairs on Coral Islet!`
              : `Matched ${state.pairsFound}/${REEF_RUNES.length} pairs before the lantern oil ran dry.`,
        });
      }, 450);
      return () => window.clearTimeout(t);
    }
  }, [state.status, state.pairsFound, state.score, onFinish]);

  const handleCardClick = (idx: number) => {
    const res = flipReefCard(state, idx);
    if (res.outcome === 'ignored') return;
    setState(res.next);

    if (res.outcome === 'first_flip') {
      soundEngine.playUiClick();
    } else if (res.outcome === 'match' || res.outcome === 'won') {
      soundEngine.playHitPerfect();
    } else if (res.outcome === 'mismatch') {
      soundEngine.playMiss();
      window.setTimeout(() => {
        setState((prev) => clearReefMismatch(prev));
      }, 650);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-pixel text-[#d4a65a]">
        <span className="font-mono-num text-[#a3dafc]">
          PAIRS: {state.pairsFound}/{REEF_RUNES.length}
        </span>
        <span className="font-mono-num text-[#e88a74]">
          TURNS LEFT: {state.turnsLeft}/{state.maxTurns}
        </span>
        <span className="font-mono-num text-[#fde08d]">SCORE: {state.score}</span>
      </div>

      <div className="grid grid-cols-4 gap-2.5 p-3 bg-[#0e1929] border-2 border-[#4e789c]">
        {state.cards.map((card, idx) => {
          const isOpen = card.matched || state.flippedIndices.includes(idx);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleCardClick(idx)}
              aria-label={isOpen ? `Chart tile ${card.rune}` : `Hidden chart tile ${idx + 1}`}
              className="pixel-btn h-20 border-2 flex flex-col items-center justify-center gap-1 cursor-pointer"
              style={{
                backgroundColor: card.matched
                  ? '#19454f'
                  : isOpen
                  ? '#213957'
                  : '#152338',
                borderColor: card.matched
                  ? '#5bc0be'
                  : isOpen
                  ? '#f5b041'
                  : '#465e80',
              }}
            >
              {isOpen ? (
                <>
                  {renderRuneSvg(card.rune)}
                  <span className="text-[10px] font-pixel capitalize text-[#e6dbc5]">
                    {card.rune}
                  </span>
                </>
              ) : (
                <span className="font-pixel text-base text-[#6982a6]">?</span>
              )}
            </button>
          );
        })}
      </div>

      <p className="text-xs text-[#c4d1e3]">
        Flip two nautical chart tiles at a time to match all 6 coral reef rune pairs before your lantern turns run out.
      </p>
    </div>
  );
};
