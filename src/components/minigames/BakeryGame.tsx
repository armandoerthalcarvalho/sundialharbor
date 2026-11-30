import React, { useEffect, useRef, useState } from 'react';
import {
  advanceBakeryRound,
  BAKERY_INGREDIENTS,
  BAKERY_TOTAL_ROUNDS,
  BakeryState,
  createBakeryState,
  IngredientId,
  submitBakeryIngredient,
} from '../../game/minigameLogic';
import { soundEngine } from '../../game/audio';
import { MiniGameResult } from '../../game/types';

interface BakeryGameProps {
  hasCharm: boolean;
  onFinish: (result: MiniGameResult) => void;
  onCancel: () => void;
}

export const BakeryGame: React.FC<BakeryGameProps> = ({ hasCharm, onFinish, onCancel }) => {
  const [state, setState] = useState<BakeryState>(() => createBakeryState(hasCharm));
  const [litIngredient, setLitIngredient] = useState<IngredientId | null>(null);
  const [statusBanner, setStatusBanner] = useState('Watch Chef Taro’s spice lanterns...');
  const finishedRef = useRef(false);

  // Playback the recipe sequence whenever phase === 'showing'
  useEffect(() => {
    if (state.phase !== 'showing') return;
    setStatusBanner(`Order ${state.round}/${BAKERY_TOTAL_ROUNDS}: Watch the spice order...`);
    let cancelled = false;
    const timers: number[] = [];

    state.sequence.forEach((ingId, idx) => {
      const startMs = 450 + idx * 620;
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return;
          setLitIngredient(ingId);
          soundEngine.playNote(ingId);
        }, startMs)
      );
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return;
          setLitIngredient(null);
        }, startMs + 390)
      );
    });

    const endMs = 450 + state.sequence.length * 620 + 180;
    timers.push(
      window.setTimeout(() => {
        if (cancelled) return;
        setState((prev) => (prev.phase === 'showing' ? { ...prev, phase: 'input' } : prev));
        setStatusBanner('Your turn! Repeat the spice order (keys 1–4 or click).');
      }, endMs)
    );

    return () => {
      cancelled = true;
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [state.phase, state.round, state.sequence]);

  // Advance round after brief clear celebration
  useEffect(() => {
    if (state.phase !== 'round_clear') return;
    setStatusBanner('Order baked to perfection! Next order coming up...');
    const t = window.setTimeout(() => {
      setState((prev) => advanceBakeryRound(prev));
    }, 850);
    return () => window.clearTimeout(t);
  }, [state.phase]);

  // Trigger win/loss completion callback
  useEffect(() => {
    if ((state.phase === 'won' || state.phase === 'lost') && !finishedRef.current) {
      finishedRef.current = true;
      if (state.phase === 'won') soundEngine.playShardFanfare();
      else soundEngine.playMiss();
      const t = window.setTimeout(() => {
        onFinish({
          miniGameId: 'bakery',
          shardId: 'hearth',
          won: state.phase === 'won',
          score: state.score,
          shellsEarned: state.phase === 'won' ? 3 : Math.max(0, state.round - 1),
          summary:
            state.phase === 'won'
              ? 'All three twilight pastry orders came out golden and fragrant!'
              : `Completed ${state.round - 1}/${BAKERY_TOTAL_ROUNDS} orders before the batch burned.`,
        });
      }, 450);
      return () => window.clearTimeout(t);
    }
  }, [state.phase, state.round, state.score, onFinish]);

  const handlePick = (id: IngredientId) => {
    if (state.phase !== 'input') return;
    setLitIngredient(id);
    window.setTimeout(() => setLitIngredient((curr) => (curr === id ? null : curr)), 210);

    const res = submitBakeryIngredient(state, id);
    setState(res.next);

    if (res.outcome === 'correct_step') {
      soundEngine.playNote(id);
    } else if (res.outcome === 'round_complete' || res.outcome === 'won') {
      soundEngine.playHitPerfect();
    } else if (res.outcome === 'mistake' || res.outcome === 'lost') {
      soundEngine.playMiss();
      setStatusBanner(
        res.outcome === 'lost'
          ? 'Oops—the oven scorched the last batch!'
          : 'Wrong spice! Watch closely and try this order again.'
      );
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
        return;
      }
      if (e.key >= '1' && e.key <= '4' && !e.repeat) {
        e.preventDefault();
        handlePick((Number(e.key) - 1) as IngredientId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-pixel text-[#d4a65a]">
        <span className="font-mono-num">
          ORDER: {state.round}/{BAKERY_TOTAL_ROUNDS}
        </span>
        <span className="font-mono-num text-[#e88a74]">
          TRIES LEFT: {state.mistakesLeft}
        </span>
        <span className="font-mono-num text-[#fde08d]">SCORE: {state.score}</span>
      </div>

      {/* Recipe progress dots */}
      <div className="px-4 py-3 bg-[#0e1726] border-2 border-[#465a78] flex flex-col items-center gap-2.5">
        <div className="text-xs md:text-sm font-semibold text-[#f4ead5] text-center">
          {statusBanner}
        </div>
        <div className="flex items-center gap-2">
          {state.sequence.map((_, idx) => {
            const done = idx < state.inputIndex;
            return (
              <span
                key={`step-${state.round}-${idx}`}
                className="w-4 h-4 border-2 border-[#0a111d] inline-block"
                style={{
                  backgroundColor: done ? '#7be3b5' : '#243550',
                }}
              />
            );
          })}
        </div>
      </div>

      {/* 4 Large Accessible Pixel Spice Stations */}
      <div className="grid grid-cols-2 gap-3">
        {BAKERY_INGREDIENTS.map((ing) => {
          const isLit = litIngredient === ing.id;
          return (
            <button
              key={ing.id}
              type="button"
              disabled={state.phase !== 'input'}
              onClick={() => handlePick(ing.id)}
              className="pixel-btn min-h-[82px] p-3 border-2 flex flex-col items-center justify-center gap-1.5 cursor-pointer disabled:cursor-default"
              style={{
                backgroundColor: isLit ? ing.color : '#16243a',
                borderColor: isLit ? '#ffffff' : ing.color,
                color: isLit ? '#0d1522' : '#f4ead5',
                transform: isLit ? 'scale(1.03)' : 'scale(1)',
              }}
            >
              <svg viewBox="0 0 20 20" className="w-7 h-7" aria-hidden="true">
                <rect x="3" y="8" width="14" height="8" fill={isLit ? '#0d1522' : ing.color} stroke="#0a111d" strokeWidth="2" />
                <rect x="5" y="4" width="10" height="5" fill={isLit ? '#ffffff' : ing.accent} stroke="#0a111d" strokeWidth="1.5" />
              </svg>
              <span className="text-xs font-bold">{ing.name}</span>
              <span className="text-[11px] opacity-85 font-mono-num">Key [{ing.key}]</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
