import React from 'react';
import { SaveData } from '../game/types';
import { countCollectedShards, countCompletedSideQuests } from '../game/storage';
import { TOTAL_ISLANDS, TOTAL_SHARDS, TOTAL_SIDE_QUESTS } from '../game/worldData';

interface TitleOverlayProps {
  hasSave: boolean;
  savedPreview: SaveData;
  onStartContinue: () => void;
  onStartNew: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  hasSave,
  savedPreview,
  onStartContinue,
  onStartNew,
}) => {
  const shardsCount = countCollectedShards(savedPreview);
  const questsCount = countCompletedSideQuests(savedPreview);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10 pointer-events-none">
      {/* Upper calm area: bespoke inline SVG Title Lockup positioned cleanly without blocking center */}
      <div className="flex flex-col items-start md:items-center mt-4 md:mt-8 max-w-2xl md:mx-auto pointer-events-auto">
        <div
          className="px-6 py-5 md:px-10 md:py-7 text-center"
          style={{
            backgroundColor: 'rgba(12, 21, 36, 0.86)',
            border: '3px solid #d4a65a',
            boxShadow: 'inset 0 0 0 2px #09101d, 0 10px 0 rgba(7, 11, 20, 0.82)',
          }}
        >
          {/* Bespoke inline SVG Sundial Lighthouse Emblem + Title Lockup */}
          <svg
            viewBox="0 0 420 112"
            className="w-full max-w-[380px] h-auto mx-auto mb-3"
            role="img"
            aria-label="Sundial Harbor"
          >
            {/* Lighthouse Crest Icon */}
            <g transform="translate(186, 4)">
              {/* Beacon rays */}
              <polygon points="24,12 2,4 2,20" fill="#fde08d" opacity="0.45" />
              <polygon points="24,12 46,4 46,20" fill="#fde08d" opacity="0.45" />
              {/* Cupola */}
              <rect x="20" y="2" width="8" height="4" fill="#d4a65a" />
              <rect x="18" y="6" width="12" height="3" fill="#0d1522" />
              {/* Lantern Room */}
              <rect x="19" y="9" width="10" height="7" fill="#fff3c4" stroke="#0d1522" strokeWidth="2" />
              {/* Tower */}
              <rect x="17" y="16" width="14" height="6" fill="#ebe1cc" stroke="#0d1522" strokeWidth="2" />
              <rect x="16" y="22" width="16" height="6" fill="#c44b3b" stroke="#0d1522" strokeWidth="2" />
              <rect x="14" y="28" width="20" height="5" fill="#536278" stroke="#0d1522" strokeWidth="2" />
            </g>

            {/* Horizontal brass rule with diamond */}
            <line x1="40" y1="45" x2="188" y2="45" stroke="#8a6c42" strokeWidth="2" />
            <polygon points="210,40 216,45 210,50 204,45" fill="#f5b041" />
            <line x1="232" y1="45" x2="380" y2="45" stroke="#8a6c42" strokeWidth="2" />

            {/* Stylized Pixel Display Title */}
            <text
              x="210"
              y="82"
              textAnchor="middle"
              fill="#f7ecd4"
              stroke="#0a111d"
              strokeWidth="6"
              paintOrder="stroke fill"
              style={{
                fontFamily: "'Silkscreen', monospace",
                fontSize: '32px',
                fontWeight: 700,
                letterSpacing: '2px',
              }}
            >
              SUNDIAL HARBOR
            </text>

            {/* Crisp subtitle inside lockup */}
            <text
              x="210"
              y="104"
              textAnchor="middle"
              fill="#d4a65a"
              style={{
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                fontSize: '11px',
                fontWeight: 600,
                letterSpacing: '2.5px',
              }}
            >
              16-ISLAND ARCHIPELAGO · 8 SUNSHARDS · 20 QUESTS
            </text>
          </svg>

          {hasSave && (
            <p className="text-xs text-[#c7d3e3] mb-4 font-mono-num">
              Saved Campaign · {shardsCount}/{TOTAL_SHARDS} Shards · {questsCount}/
              {TOTAL_SIDE_QUESTS} Quests · {savedPreview.visitedIslands.length}/{TOTAL_ISLANDS}{' '}
              Isles · {savedPreview.shells} Shells
              {savedPreview.lighthouseLit ? ' · Lighthouse Lit' : ''}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
            <button
              type="button"
              data-start="true"
              onClick={onStartContinue}
              className="pixel-btn px-7 py-3 text-sm md:text-base font-bold text-[#0e1726] bg-[#f5b041] hover:bg-[#ffc45e] border-2 border-[#fff3c4] shadow-[0_4px_0_#7d4e11] cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde08d]"
            >
              {hasSave ? 'Continue Journey' : 'Start Journey'}
            </button>

            {hasSave && (
              <button
                type="button"
                onClick={onStartNew}
                className="pixel-btn px-5 py-3 text-xs md:text-sm text-[#e8dcc5] bg-[#1e2f4a] hover:bg-[#2a4163] border-2 border-[#8a6c42] shadow-[0_4px_0_#0b1320] cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5b041]"
              >
                New Journey
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bottom safe-margin flat control hint line */}
      <div className="w-full text-center pb-1">
        <p className="inline-block px-4 py-1.5 text-xs md:text-sm text-[#e7dcc7] bg-[#0c1524]/80 font-medium tracking-wide">
          WASD Move · E Interact · F Attack · Q Weapon · H Helicopter · J Journal · Esc Pause
        </p>
      </div>
    </div>
  );
};
