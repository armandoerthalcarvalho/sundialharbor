import React, { useEffect, useRef, useState } from 'react';
import {
  createGardenState,
  GARDEN_TARGET_BLOOMS,
  GardenState,
  stepGardenState,
  tendGardenPlot,
} from '../../game/minigameLogic';
import { clampDt } from '../../game/physics';
import { soundEngine } from '../../game/audio';
import { MiniGameResult } from '../../game/types';

interface GardenGameProps {
  hasCharm: boolean;
  onFinish: (result: MiniGameResult) => void;
  onCancel: () => void;
}

export const GardenGame: React.FC<GardenGameProps> = ({ hasCharm, onFinish, onCancel }) => {
  const [state, setState] = useState<GardenState>(() => createGardenState(hasCharm));
  const stateRef = useRef(state);
  stateRef.current = state;
  const finishedRef = useRef(false);

  const handleTend = (idx: number) => {
    const res = tendGardenPlot(stateRef.current, idx);
    stateRef.current = res.next;
    setState(res.next);

    if (res.outcome === 'tended' || res.outcome === 'won') {
      soundEngine.playHitPerfect();
    } else if (res.outcome === 'briar_hit' || res.outcome === 'lost') {
      soundEngine.playMiss();
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
        return;
      }
      if (e.key >= '1' && e.key <= '9' && !e.repeat) {
        e.preventDefault();
        handleTend(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let uiAccum = 0;

    const loop = (now: number) => {
      const dt = clampDt((now - last) / 1000);
      last = now;

      const step = stepGardenState(stateRef.current, dt, hasCharm);
      stateRef.current = step.next;
      if (step.event === 'wilted' || step.event === 'lost') {
        soundEngine.playMiss();
      }

      uiAccum += dt;
      if (uiAccum >= 0.05 || step.event !== 'none') {
        uiAccum = 0;
        setState(step.next);
      }

      if ((step.next.status === 'won' || step.next.status === 'lost') && !finishedRef.current) {
        finishedRef.current = true;
        if (step.next.status === 'won') soundEngine.playShardFanfare();
        window.setTimeout(() => {
          onFinish({
            miniGameId: 'garden',
            shardId: 'grove',
            won: step.next.status === 'won',
            score: step.next.score,
            shellsEarned: step.next.status === 'won' ? 3 : Math.floor(step.next.tended / 4),
            summary:
              step.next.status === 'won'
                ? `Watered all ${GARDEN_TARGET_BLOOMS} nocturnal Moon-Buds in full bloom!`
                : `Tended ${step.next.tended}/${GARDEN_TARGET_BLOOMS} Moon-Buds before the grove wilted.`,
          });
        }, 420);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [hasCharm, onFinish]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-pixel text-[#d4a65a]">
        <span className="font-mono-num text-[#7be3b5]">
          BLOOMS: {state.tended}/{GARDEN_TARGET_BLOOMS}
        </span>
        <span className="font-mono-num text-[#e88a74]">
          HEARTS: {state.hearts}/{state.maxHearts}
        </span>
        <span className="font-mono-num text-[#fde08d]">SCORE: {state.score}</span>
      </div>

      <div className="grid grid-cols-3 gap-2.5 p-3 bg-[#101c24] border-2 border-[#4d7d5e]">
        {state.plots.map((plot, idx) => {
          const pct = plot.maxTimer > 0 ? Math.max(0, Math.min(100, (plot.timer / plot.maxTimer) * 100)) : 0;
          return (
            <button
              key={`plot-${idx}`}
              type="button"
              onClick={() => handleTend(idx)}
              className="pixel-btn relative h-24 p-2 border-2 flex flex-col items-center justify-center gap-1 cursor-pointer"
              style={{
                backgroundColor:
                  plot.kind === 'bloom'
                    ? '#1b4a36'
                    : plot.kind === 'briar'
                    ? '#381c36'
                    : '#241c17',
                borderColor:
                  plot.kind === 'bloom'
                    ? '#52c47c'
                    : plot.kind === 'briar'
                    ? '#b052b8'
                    : '#4a3a2c',
              }}
            >
              <span className="absolute top-1 left-1.5 text-[10px] font-mono-num text-[#9ab0a8]">
                {idx + 1}
              </span>
              {plot.kind === 'bloom' && (
                <>
                  <svg viewBox="0 0 24 24" className="w-9 h-9" aria-hidden="true">
                    <rect x="10" y="13" width="4" height="8" fill="#3a8c5c" />
                    <circle cx="12" cy="9" r="6" fill="#52c47c" stroke="#0c1522" strokeWidth="2" />
                    <circle cx="12" cy="9" r="3" fill="#e8fff0" />
                  </svg>
                  <div className="w-full h-1.5 bg-[#0c1522]">
                    <div className="h-full bg-[#7be3b5]" style={{ width: `${pct}%` }} />
                  </div>
                </>
              )}
              {plot.kind === 'briar' && (
                <>
                  <svg viewBox="0 0 24 24" className="w-9 h-9" aria-hidden="true">
                    <polygon points="12,3 20,19 4,19" fill="#9b42a6" stroke="#0c1522" strokeWidth="2" />
                    <rect x="9" y="11" width="2" height="2" fill="#f7c8ff" />
                    <rect x="13" y="11" width="2" height="2" fill="#f7c8ff" />
                  </svg>
                  <span className="text-[10px] font-pixel text-[#ebb0f5]">BRIAR</span>
                </>
              )}
              {plot.kind === 'empty' && (
                <span className="text-[10px] text-[#6e5c4d]">Soil</span>
              )}
            </button>
          );
        })}
      </div>

      <p className="text-xs text-[#c4d1e3]">
        Click or press keys <strong className="text-[#fde08d]">1–9</strong> on glowing emerald{' '}
        <strong className="text-[#7be3b5]">Moon-Buds</strong> before they wilt. Avoid purple Briars!
      </p>
    </div>
  );
};
