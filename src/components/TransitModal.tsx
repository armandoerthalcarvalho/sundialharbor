import React, { useEffect, useMemo } from 'react';
import { IslandDefinition, IslandId, SaveData, TransitMode } from '../game/types';
import {
  HELICOPTER_CHARTER_COST,
  ISLAND_BY_ID,
  ISLANDS,
  SHARD_META,
  TOTAL_ISLANDS,
} from '../game/worldData';
import { canTravelByBoat, getBoatFare } from '../game/storage';
import { estimateTransitMetrics } from '../game/transit';

interface TransitModalProps {
  save: SaveData;
  mode: TransitMode;
  onChangeMode: (mode: TransitMode) => void;
  onTravel: (targetIslandId: IslandId, mode: TransitMode) => void;
  onClose: () => void;
}

const DANGER_COLORS: Record<string, string> = {
  Safe: 'text-[#7be3b5]',
  Low: 'text-[#a8f0ee]',
  Moderate: 'text-[#fde08d]',
  High: 'text-[#f08c3a]',
  Extreme: 'text-[#ff5c74]',
};

export const TransitModal: React.FC<TransitModalProps> = ({
  save,
  mode,
  onChangeMode,
  onTravel,
  onClose,
}) => {
  const current = ISLAND_BY_ID[save.currentIsland];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Precompute live route metrics (real animated voyage durations & distances) for both modes
  const metricsByIsland = useMemo(() => {
    const map = {} as Record<
      IslandId,
      {
        boat: { durationSec: number; distanceTiles: number };
        heli: { durationSec: number; distanceTiles: number };
      }
    >;
    for (const isl of ISLANDS) {
      map[isl.id] = {
        boat: estimateTransitMetrics(save.currentIsland, isl.id, 'boat'),
        heli: estimateTransitMetrics(save.currentIsland, isl.id, 'helicopter'),
      };
    }
    return map;
  }, [save.currentIsland]);

  const sections: { title: string; subtitle: string; list: IslandDefinition[] }[] = [
    {
      title: 'Sundial Hub & Bridged Isles',
      subtitle: 'Sundial Isle Sanctuary (Always First) & footbridge-linked neighbor isles',
      list: ISLANDS.filter((i) => i.isCentral || i.hasBridge).sort((a, b) =>
        a.isCentral ? -1 : b.isCentral ? 1 : 0
      ),
    },
    {
      title: 'Outer Archipelago',
      subtitle: 'Surrounding isles across open sea lanes',
      list: ISLANDS.filter((i) => !i.isCentral && !i.hasBridge && !i.isFarIsolated),
    },
    {
      title: 'Far Isolated Deep-Sea Reaches',
      subtitle: 'Distant uncharted atolls & spires · Long sea voyage or rapid Sky-Chopper flight',
      list: ISLANDS.filter((i) => i.isFarIsolated),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#070c16]/80 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Archipelago Transit Charter"
    >
      <div className="pixel-panel w-full max-w-4xl max-h-[88vh] flex flex-col p-5 md:p-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#2b3c57]">
          <div>
            <h2 className="font-pixel text-lg md:text-xl font-bold text-[#fde08d]">
              {mode === 'boat' ? 'Harbor Ferry Charter' : 'Sky-Chopper Air Charter'}
            </h2>
            <p className="text-xs md:text-sm text-[#c4d1e3] mt-1">
              Departing from <strong className="text-[#fff3c4]">{current.name}</strong> ·{' '}
              <span className="font-mono-num text-[#87e5e0]">{save.shells} Tide Shells</span> ·{' '}
              <span className="font-mono-num text-[#b8c7db]">
                {save.visitedIslands.length}/{TOTAL_ISLANDS} Islands Charted
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Transit Menu"
            className="pixel-btn px-3 py-1.5 text-xs bg-[#1e2f4a] hover:bg-[#2a4163] border-2 border-[#8a6c42] text-[#f4ead5] cursor-pointer shrink-0"
          >
            Close [Esc]
          </button>
        </div>

        {/* Crossing Mode Switcher & Live Speed Comparison */}
        <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pb-3 border-b border-[#21314a]">
          <div className="flex flex-wrap gap-2" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'boat'}
              onClick={() => onChangeMode('boat')}
              className={`pixel-btn px-3.5 py-2 text-xs font-pixel cursor-pointer border-2 ${
                mode === 'boat'
                  ? 'bg-[#5bc0be] text-[#0b1320] border-[#d2fffd] font-bold'
                  : 'bg-[#152236] hover:bg-[#1e314d] text-[#d5e0ef] border-[#3d5475]'
              }`}
            >
              Ferry Boat · 24 kn · 1–5 Shells
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'helicopter'}
              onClick={() => onChangeMode('helicopter')}
              className={`pixel-btn px-3.5 py-2 text-xs font-pixel cursor-pointer border-2 ${
                mode === 'helicopter'
                  ? 'bg-[#f5b041] text-[#0e1726] border-[#fff3c4] font-bold'
                  : 'bg-[#152236] hover:bg-[#1e314d] text-[#d5e0ef] border-[#3d5475]'
              }`}
            >
              Sky-Chopper · 92 kn (~4.6× Faster) · {HELICOPTER_CHARTER_COST} Shells
            </button>
          </div>
          <span className="text-[11px] text-[#9cb0c9]">
            {mode === 'boat'
              ? 'Navigates open sea lanes in real time via Sundial Hub.'
              : `Flies direct straight-line over land & sea to any of the ${TOTAL_ISLANDS} helipads.`}
          </span>
        </div>

        {/* Grouped 12 Islands Grid */}
        <div className="mt-4 overflow-y-auto pr-1 flex-1 space-y-5">
          {sections.map((sec) => (
            <section key={sec.title}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1.5 mb-2.5 border-b border-[#1f2f47]">
                <h3 className="font-pixel text-xs text-[#fde08d] tracking-wide uppercase">
                  {sec.title}
                </h3>
                <span className="text-[11px] text-[#8ea3bf]">{sec.subtitle}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {sec.list.map((isl) => {
                  const isHere = isl.id === save.currentIsland;
                  const visited = save.visitedIslands.includes(isl.id);
                  const shardMeta = isl.shardId ? SHARD_META[isl.shardId] : null;
                  const shardDone = isl.shardId ? save.shards[isl.shardId] : false;
                  const m = metricsByIsland[isl.id];

                  const boatAllowed = canTravelByBoat(save.currentIsland, isl.id);
                  const fare =
                    mode === 'boat'
                      ? getBoatFare(save.currentIsland, isl.id, save.shells)
                      : HELICOPTER_CHARTER_COST;
                  const canAfford = save.shells >= fare;
                  const disabled = isHere || (mode === 'boat' && !boatAllowed) || !canAfford;

                  const activeEta =
                    mode === 'boat' ? m.boat.durationSec : m.heli.durationSec;

                  let actionLabel = '';
                  if (isHere) {
                    actionLabel = 'Current Location';
                  } else if (mode === 'boat') {
                    if (!boatAllowed) {
                      actionLabel = 'Via Sundial Hub / Heli';
                    } else if (fare === 0) {
                      actionLabel = `Rowboat Free · ~${activeEta.toFixed(1)}s`;
                    } else {
                      actionLabel = `Sail (${fare} ${fare === 1 ? 'Shell' : 'Shells'}) · ~${activeEta.toFixed(1)}s`;
                    }
                  } else {
                    actionLabel = `Fly Direct (${fare} Shells) · ~${activeEta.toFixed(1)}s`;
                  }

                  return (
                    <div
                      key={isl.id}
                      data-testid={`transit-card-${isl.id}`}
                      className={`p-3 bg-[#101a2b] border flex flex-col justify-between gap-2 ${
                        isHere
                          ? 'border-[#f5b041]'
                          : isl.isFarIsolated
                          ? 'border-[#5a4e7a]'
                          : 'border-[#2d405c]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-pixel text-xs font-bold text-[#f7ecd4]">
                            {isl.name}
                          </span>
                          <span className={`text-[11px] font-semibold ${DANGER_COLORS[isl.danger]}`}>
                            {isl.danger}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#9cb0c9] mt-0.5">{isl.subtitle}</div>

                        {/* Live Boat vs Helicopter ETA comparison line */}
                        {!isHere && (
                          <div className="flex items-center justify-between text-[11px] font-mono-num mt-1.5 text-[#a9bbd4]">
                            <span>Boat ~{m.boat.durationSec.toFixed(1)}s</span>
                            <span className="text-[#fde08d]">
                              Chopper ~{m.heli.durationSec.toFixed(1)}s
                            </span>
                          </div>
                        )}

                        <div className="flex items-center justify-between text-[11px] mt-1.5 pt-1 border-t border-[#1e2d45]">
                          <span className="text-[#c4d1e3]">
                            {isl.isCentral
                              ? 'Central Sanctuary'
                              : isl.linkedBridgeNote
                              ? isl.linkedBridgeNote
                              : isl.isFarIsolated
                              ? 'Far Isolated Reach'
                              : isl.hasBridge
                              ? 'Bridged (Free Walk)'
                              : 'Outer Island'}
                          </span>
                          {shardMeta ? (
                            <span className={shardDone ? 'text-[#7be3b5]' : 'text-[#fde08d]'}>
                              {shardDone ? 'Shard Restored' : shardMeta.name}
                            </span>
                          ) : (
                            <span className="text-[#8ea3bf]">
                              {visited ? 'Charted' : 'Uncharted'}
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        data-testid={`transit-go-${isl.id}`}
                        disabled={disabled}
                        onClick={() => onTravel(isl.id, mode)}
                        className={`pixel-btn w-full py-1.5 text-xs font-pixel border-2 ${
                          disabled
                            ? 'bg-[#172233] text-[#6d809c] border-[#273852] cursor-not-allowed'
                            : mode === 'helicopter'
                            ? 'bg-[#f5b041] hover:bg-[#ffc45e] text-[#0e1726] border-[#fff3c4] font-bold cursor-pointer'
                            : 'bg-[#2a6f78] hover:bg-[#368b96] text-[#f4fffd] border-[#87e5e0] font-bold cursor-pointer'
                        }`}
                      >
                        {actionLabel}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};
