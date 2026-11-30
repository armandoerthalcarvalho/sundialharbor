import React from 'react';
import { NearbyTarget, SaveData, TransitProgressSnapshot } from '../game/types';
import {
  ISLAND_BY_ID,
  SHARD_META,
  SHARD_ORDER,
  TOTAL_SHARDS,
  TOTAL_SIDE_QUESTS,
  WEAPONS,
} from '../game/worldData';
import { computeWeaponPower } from '../game/combat';

interface GameHUDProps {
  save: SaveData;
  nearby: NearbyTarget | null;
  toastMessage: string | null;
  transitProgress: TransitProgressSnapshot | null;
  onOpenJournal: () => void;
  onOpenHeli: () => void;
  onCycleWeapon: () => void;
  onAttackClick: () => void;
  onToggleMute: () => void;
  onOpenPause: () => void;
  onInteractClick: () => void;
  onVirtualMove: (dx: number, dy: number) => void;
}

function getPhaseLabel(snap: TransitProgressSnapshot): string {
  if (snap.mode === 'helicopter') {
    if (snap.phase === 'boarding') return 'LIFTOFF';
    if (snap.phase === 'landing') return 'TOUCHDOWN';
    return 'DIRECT FLIGHT';
  }
  if (snap.phase === 'boarding') return 'CASTING OFF';
  if (snap.phase === 'landing') return 'DOCKING';
  return 'SAILING OPEN SEA';
}

export const GameHUD: React.FC<GameHUDProps> = ({
  save,
  nearby,
  toastMessage,
  transitProgress,
  onOpenJournal,
  onOpenHeli,
  onCycleWeapon,
  onAttackClick,
  onToggleMute,
  onOpenPause,
  onInteractClick,
  onVirtualMove,
}) => {
  const shardCount = SHARD_ORDER.filter((id) => save.shards[id]).length;
  const completedQuests = Object.values(save.sideQuests).filter((s) => s === 'completed').length;
  const currentIsland = ISLAND_BY_ID[save.currentIsland];
  const weaponDef = save.equippedWeapon ? WEAPONS[save.equippedWeapon] : null;
  const weaponPower = save.equippedWeapon
    ? computeWeaponPower(save.equippedWeapon, shardCount)
    : null;
  const isTraveling = transitProgress !== null;
  const isCriticalHp = save.playerHearts === 1 && !isTraveling;

  const stopBtnFocus = (e: React.MouseEvent<HTMLButtonElement>, fn: () => void) => {
    e.currentTarget.blur();
    fn();
  };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 md:p-4">
      {/* Subtle permadeath danger peripheral cue when down to last Heart */}
      {isCriticalHp && (
        <div
          className="fixed inset-0 pointer-events-none low-hp-vignette"
          aria-hidden="true"
        />
      )}

      {/* Top Perimeter Clusters */}
      <div className="relative flex items-start justify-between gap-2">
        {/* Top-Left: Compact Telemetry Bar + Integrated Location & Weapon Strip */}
        <div className="flex flex-col gap-1.5 items-start">
          <div className="pointer-events-auto pixel-panel-dark flex flex-wrap items-center gap-3 px-3 py-2">
            {/* Permadeath Hearts */}
            <div
              className="flex flex-col gap-1"
              aria-label={`Health: ${save.playerHearts} of ${save.maxHearts} hearts`}
            >
              <span
                className={`text-[9px] font-pixel tracking-wider leading-none ${
                  isCriticalHp ? 'text-[#ff6b81]' : 'text-[#e8a296]'
                }`}
              >
                {isCriticalHp ? 'DANGER' : 'LIFE'}
              </span>
              <div className="flex items-center gap-1">
                {Array.from({ length: save.maxHearts }).map((_, idx) => {
                  const full = idx < save.playerHearts;
                  return (
                    <svg
                      key={idx}
                      viewBox="0 0 16 16"
                      className="w-4 h-4"
                      aria-hidden="true"
                    >
                      <path
                        d="M8 14 L2 8 C0.5 6 1.5 2.5 4.5 2.5 C6.2 2.5 7.3 3.5 8 4.8 C8.7 3.5 9.8 2.5 11.5 2.5 C14.5 2.5 15.5 6 14 8 Z"
                        fill={full ? '#ef4444' : '#241821'}
                        stroke="#09101c"
                        strokeWidth="1.5"
                      />
                      {full && <rect x="4" y="4.5" width="2.2" height="1.6" fill="#ffaba8" />}
                    </svg>
                  );
                })}
              </div>
            </div>

            <div className="w-[2px] h-7 bg-[#293a54]" aria-hidden="true" />

            {/* 8 Sunshard Sockets */}
            <div className="flex flex-col gap-1">
              <span className="text-[9px] font-pixel tracking-wider text-[#cbb998] leading-none font-mono-num">
                SHARDS {shardCount}/{TOTAL_SHARDS}
              </span>
              <div
                className="flex items-center gap-0.5"
                aria-label={`Sunshards collected: ${shardCount} of ${TOTAL_SHARDS}`}
              >
                {SHARD_ORDER.map((id) => {
                  const collected = save.shards[id];
                  const meta = SHARD_META[id];
                  return (
                    <svg
                      key={id}
                      viewBox="0 0 20 20"
                      className="w-3.5 h-3.5 md:w-4 md:h-4"
                      role="img"
                      aria-label={`${meta.name}: ${collected ? 'Collected' : 'Missing'}`}
                    >
                      <polygon
                        points="10,1 18,10 10,19 2,10"
                        fill={collected ? meta.color : '#162133'}
                        stroke="#09101c"
                        strokeWidth="2"
                      />
                      {collected ? (
                        <polygon points="10,4 14,10 10,13 6,10" fill={meta.glow} />
                      ) : (
                        <polygon points="10,5 14,10 10,15 6,10" fill="#0c1524" />
                      )}
                    </svg>
                  );
                })}
              </div>
            </div>

            <div className="w-[2px] h-7 bg-[#293a54]" aria-hidden="true" />

            {/* Tide Shells */}
            <div className="flex items-center gap-1.5" aria-label={`Tide Shells: ${save.shells}`}>
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                <circle cx="12" cy="12" r="9" fill="#5bc0be" stroke="#09101c" strokeWidth="2.5" />
                <path
                  d="M12 6 C16 6 17 11 14 14 C11 16 8 14 9 11 C10 9 13 9 13 11"
                  fill="none"
                  stroke="#e8fffd"
                  strokeWidth="2"
                />
              </svg>
              <div className="flex flex-col">
                <span className="text-[9px] font-pixel tracking-wider text-[#cbb998] leading-none">
                  SHELLS
                </span>
                <span
                  data-testid="hud-shells"
                  className="text-sm font-pixel font-bold text-[#f7ecd4] leading-tight font-mono-num"
                >
                  {save.shells}
                </span>
              </div>
            </div>

            <div className="hidden sm:block w-[2px] h-7 bg-[#293a54]" aria-hidden="true" />

            {/* Side Quests */}
            <div
              className="hidden sm:flex flex-col"
              aria-label={`Side Quests completed: ${completedQuests} of ${TOTAL_SIDE_QUESTS}`}
            >
              <span className="text-[9px] font-pixel tracking-wider text-[#cbb998] leading-none">
                QUESTS
              </span>
              <span className="text-sm font-pixel font-bold text-[#9df2bd] leading-tight font-mono-num">
                {completedQuests}/{TOTAL_SIDE_QUESTS}
              </span>
            </div>
          </div>

          {/* Slim Cohesive Island & Weapon Bar (hidden while airborne/sailing to keep canvas open) */}
          {!isTraveling && (
            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
              <div className="px-2.5 py-1 bg-[#0d1626]/92 border border-[#3e5678] text-[11px] font-pixel text-[#dce6f5] flex items-center gap-2">
                <span>{currentIsland.name}</span>
                {currentIsland.isFarIsolated && (
                  <span className="text-[9px] text-[#f5b041]">· FAR REACH</span>
                )}
              </div>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => stopBtnFocus(e, onCycleWeapon)}
                title="Switch Weapon [Q] · Attack [F]"
                className="pixel-btn px-2.5 py-1 bg-[#142033]/94 hover:bg-[#1e314d] border border-[#9c7948] text-[11px] font-pixel text-[#fde08d] cursor-pointer flex items-center gap-1.5"
              >
                {weaponDef && weaponPower ? (
                  <>
                    <span
                      className="inline-block w-2 h-2 border border-[#09101c]"
                      style={{ backgroundColor: weaponDef.color }}
                      aria-hidden="true"
                    />
                    <span>{weaponDef.name}</span>
                    <span className="text-[10px] text-[#b8c7db] font-mono-num">
                      {weaponPower.damage} DMG
                    </span>
                    <span className="text-[9px] text-[#9cb0c9]">F · Q</span>
                  </>
                ) : (
                  <span className="text-[#c5b394]">Unarmed · Forge at Orin</span>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Top-Right: Consistent Square Nautical Utility Buttons with Subtle Shortcut Keycaps */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          {!isTraveling && (
            <>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => stopBtnFocus(e, onOpenHeli)}
                aria-label="Charter Sky-Chopper (H)"
                title="Charter Sky-Chopper [H] (12 Shells · Fast Direct Flight)"
                className="relative pixel-btn w-10 h-10 flex items-center justify-center bg-[#2a1d22] hover:bg-[#3f2930] border-2 border-[#f5b041] shadow-[0_3px_0_#09101c] cursor-pointer text-[#fde08d]"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
                  <rect x="4" y="4" width="16" height="2" fill="#f7ecd4" />
                  <rect x="11" y="6" width="2" height="3" fill="#b8c7db" />
                  <rect x="7" y="9" width="11" height="6" rx="1" fill="#d94545" stroke="#09101c" strokeWidth="1.5" />
                  <rect x="13" y="10" width="4" height="3" fill="#9de8f7" />
                  <rect x="3" y="11" width="5" height="2" fill="#f5b041" />
                  <rect x="7" y="17" width="11" height="1.5" fill="#9cb0c9" />
                </svg>
                <span className="absolute -bottom-1 -right-1 px-1 bg-[#09101c] border border-[#f5b041] text-[8px] font-pixel text-[#fde08d] leading-tight">
                  H
                </span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => stopBtnFocus(e, onOpenJournal)}
                aria-label="Open Harbor Journal (J)"
                title="Harbor Journal & Armory [J]"
                className="relative pixel-btn w-10 h-10 flex items-center justify-center bg-[#162235] hover:bg-[#223552] border-2 border-[#9c7948] shadow-[0_3px_0_#09101c] cursor-pointer text-[#f4ead5]"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
                  <rect x="4" y="3" width="16" height="18" rx="1" fill="#8a6c42" stroke="#09101c" strokeWidth="2" />
                  <rect x="7" y="6" width="10" height="3" fill="#f7ecd4" />
                  <rect x="7" y="11" width="10" height="2" fill="#f7ecd4" />
                  <rect x="7" y="15" width="7" height="2" fill="#f7ecd4" />
                </svg>
                <span className="absolute -bottom-1 -right-1 px-1 bg-[#09101c] border border-[#9c7948] text-[8px] font-pixel text-[#f4ead5] leading-tight">
                  J
                </span>
              </button>
            </>
          )}

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => stopBtnFocus(e, onToggleMute)}
            aria-label={save.muted ? 'Unmute Sound (M)' : 'Mute Sound (M)'}
            title={save.muted ? 'Unmute [M]' : 'Mute [M]'}
            className="relative pixel-btn w-10 h-10 flex items-center justify-center bg-[#162235] hover:bg-[#223552] border-2 border-[#9c7948] shadow-[0_3px_0_#09101c] cursor-pointer text-[#f4ead5]"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
              <polygon points="4,9 9,9 14,5 14,19 9,15 4,15" fill="#f5b041" stroke="#09101c" strokeWidth="2" />
              {save.muted ? (
                <path d="M17 9 L21 15 M21 9 L17 15" stroke="#e86f51" strokeWidth="2.5" strokeLinecap="square" />
              ) : (
                <path d="M17 9 C19 10.5 19 13.5 17 15 M19.5 6.5 C22.5 9.5 22.5 14.5 19.5 17.5" fill="none" stroke="#9be7e5" strokeWidth="2" />
              )}
            </svg>
            <span className="absolute -bottom-1 -right-1 px-1 bg-[#09101c] border border-[#9c7948] text-[8px] font-pixel text-[#f4ead5] leading-tight">
              M
            </span>
          </button>

          {!isTraveling && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => stopBtnFocus(e, onOpenPause)}
              aria-label="Pause Game (P or Esc)"
              title="Pause [P / Esc]"
              className="relative pixel-btn w-10 h-10 flex items-center justify-center bg-[#162235] hover:bg-[#223552] border-2 border-[#9c7948] shadow-[0_3px_0_#09101c] cursor-pointer text-[#f4ead5]"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
                <rect x="6" y="5" width="4" height="14" fill="#f4ead5" stroke="#09101c" strokeWidth="1.5" />
                <rect x="14" y="5" width="4" height="14" fill="#f4ead5" stroke="#09101c" strokeWidth="1.5" />
              </svg>
              <span className="absolute -bottom-1 -right-1 px-1 bg-[#09101c] border border-[#9c7948] text-[8px] font-pixel text-[#f4ead5] leading-tight">
                P
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Transient Event Toast — anchored near top-center perimeter so playfield center stays open */}
      {toastMessage && !isTraveling && (
        <div className="fixed top-24 md:top-4 left-1/2 -translate-x-1/2 z-20 max-w-[90vw] text-center px-4 py-1.5 text-xs font-pixel text-[#fff3c4] bg-[#152134] border-2 border-[#f5b041] shadow-[0_4px_0_#09101c]">
          {toastMessage}
        </div>
      )}

      {/* Bottom Area: Live Voyage Progress Strip OR Exploration Prompts */}
      {transitProgress ? (
        <div
          data-testid="voyage-hud"
          className="mx-auto mb-1 w-full max-w-md pixel-panel-dark px-4 py-2.5"
          style={{
            borderColor: transitProgress.mode === 'helicopter' ? '#f5b041' : '#5bc0be',
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="font-pixel text-[11px] font-bold shrink-0"
                style={{
                  color: transitProgress.mode === 'helicopter' ? '#fde08d' : '#87e5e0',
                }}
              >
                {transitProgress.mode === 'helicopter' ? 'SKY-CHOPPER' : 'HARBOR FERRY'}
              </span>
              <span className="text-[11px] text-[#9cb0c9]">·</span>
              <span className="text-[11px] font-pixel text-[#dce6f5] truncate">
                {getPhaseLabel(transitProgress)}
              </span>
            </div>
            <span className="font-mono-num text-xs font-bold text-[#fff3c4] shrink-0">
              ETA {transitProgress.remainingSec.toFixed(1)}s
            </span>
          </div>

          <div className="flex items-center justify-between text-xs text-[#c7d4e6] mt-1">
            <span className="truncate">
              {ISLAND_BY_ID[transitProgress.fromIslandId].name} →{' '}
              <strong className="text-[#f7ecd4]">
                {ISLAND_BY_ID[transitProgress.toIslandId].name}
              </strong>
            </span>
            <span className="font-mono-num text-[11px] text-[#9cb0c9] shrink-0 ml-2">
              {transitProgress.speedKnots} kn
            </span>
          </div>

          <div className="mt-2 h-2 bg-[#09101c] border border-[#2d405c] overflow-hidden">
            <div
              className="h-full"
              style={{
                width: `${Math.round(transitProgress.progress * 100)}%`,
                backgroundColor:
                  transitProgress.mode === 'helicopter' ? '#f5b041' : '#5bc0be',
              }}
            />
          </div>
        </div>
      ) : (
        <div className="flex items-end justify-between gap-3">
          {/* Mobile D-pad */}
          <div className="md:hidden pointer-events-auto grid grid-cols-3 gap-1 w-32 h-32">
            <div />
            <button
              type="button"
              aria-label="Move Up"
              onPointerDown={() => onVirtualMove(0, -1)}
              onPointerUp={() => onVirtualMove(0, 0)}
              onPointerLeave={() => onVirtualMove(0, 0)}
              className="bg-[#162235]/90 border-2 border-[#8a6c42] text-[#f4ead5] font-pixel text-sm flex items-center justify-center active:bg-[#2b4263]"
            >
              ▲
            </button>
            <div />
            <button
              type="button"
              aria-label="Move Left"
              onPointerDown={() => onVirtualMove(-1, 0)}
              onPointerUp={() => onVirtualMove(0, 0)}
              onPointerLeave={() => onVirtualMove(0, 0)}
              className="bg-[#162235]/90 border-2 border-[#8a6c42] text-[#f4ead5] font-pixel text-sm flex items-center justify-center active:bg-[#2b4263]"
            >
              ◀
            </button>
            <div />
            <button
              type="button"
              aria-label="Move Right"
              onPointerDown={() => onVirtualMove(1, 0)}
              onPointerUp={() => onVirtualMove(0, 0)}
              onPointerLeave={() => onVirtualMove(0, 0)}
              className="bg-[#162235]/90 border-2 border-[#8a6c42] text-[#f4ead5] font-pixel text-sm flex items-center justify-center active:bg-[#2b4263]"
            >
              ▶
            </button>
            <div />
            <button
              type="button"
              aria-label="Move Down"
              onPointerDown={() => onVirtualMove(0, 1)}
              onPointerUp={() => onVirtualMove(0, 0)}
              onPointerLeave={() => onVirtualMove(0, 0)}
              className="bg-[#162235]/90 border-2 border-[#8a6c42] text-[#f4ead5] font-pixel text-sm flex items-center justify-center active:bg-[#2b4263]"
            >
              ▼
            </button>
            <div />
          </div>

          {/* Center Contextual Interact Prompt */}
          <div className="mx-auto flex items-center gap-2">
            {nearby && (
              <button
                type="button"
                onClick={(e) => stopBtnFocus(e, onInteractClick)}
                className="pointer-events-auto pixel-btn flex items-center gap-2 px-4 py-2 bg-[#162235] hover:bg-[#223552] border-2 border-[#f5b041] shadow-[0_4px_0_#09101c] cursor-pointer text-xs md:text-sm text-[#fff3c4]"
              >
                <span className="px-1.5 py-0.5 bg-[#f5b041] text-[#0e1726] font-bold">E</span>
                <span>{nearby.label}</span>
              </button>
            )}
            {weaponDef && (
              <button
                type="button"
                onClick={(e) => stopBtnFocus(e, onAttackClick)}
                className="md:hidden pointer-events-auto pixel-btn px-3 py-2 bg-[#3d1b24] border-2 border-[#ff6b81] text-[#ffdce0] font-pixel text-xs"
              >
                Strike [F]
              </button>
            )}
          </div>

          <div className="md:hidden w-10" />
        </div>
      )}
    </div>
  );
};
