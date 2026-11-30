import React, { useEffect, useRef, useState } from 'react';
import {
  CHIMES_STRIKE_Y,
  CHIMES_TARGET_HITS,
  ChimesState,
  createChimesState,
  pluckChimeLane,
  stepChimesState,
} from '../../game/minigameLogic';
import { clampDt } from '../../game/physics';
import { soundEngine } from '../../game/audio';
import { MiniGameResult } from '../../game/types';

interface ChimesGameProps {
  hasCharm: boolean;
  onFinish: (result: MiniGameResult) => void;
  onCancel: () => void;
}

const LANE_META = [
  { key: 'A', color: '#f5b041' },
  { key: 'S', color: '#5bc0be' },
  { key: 'D', color: '#f075a8' },
  { key: 'F', color: '#b794f4' },
];

export const ChimesGame: React.FC<ChimesGameProps> = ({ hasCharm, onFinish, onCancel }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<ChimesState>(createChimesState(hasCharm));
  const laneFlashRef = useRef<number[]>([0, 0, 0, 0]);
  const finishedRef = useRef(false);

  const [hud, setHud] = useState({
    hits: 0,
    hearts: stateRef.current.hearts,
    maxHearts: stateRef.current.maxHearts,
    combo: 0,
    score: 0,
  });

  const handlePluck = (lane: 0 | 1 | 2 | 3) => {
    const res = pluckChimeLane(stateRef.current, lane);
    stateRef.current = res.next;
    laneFlashRef.current[lane] = 0.18;

    if (res.result === 'perfect' || res.result === 'good' || res.result === 'won') {
      soundEngine.playNote(lane);
    } else {
      soundEngine.playMiss();
    }

    const s = stateRef.current;
    setHud({
      hits: s.hits,
      hearts: s.hearts,
      maxHearts: s.maxHearts,
      combo: s.combo,
      score: s.score,
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        e.preventDefault();
        onCancel();
        return;
      }
      if (!e.repeat) {
        if (k === 'a' || k === '1') handlePluck(0);
        else if (k === 's' || k === '2') handlePluck(1);
        else if (k === 'd' || k === '3') handlePluck(2);
        else if (k === 'f' || k === '4') handlePluck(3);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = clampDt((now - last) / 1000);
      last = now;

      const step = stepChimesState(stateRef.current, dt);
      stateRef.current = step.next;
      if (step.event === 'missed_note' || step.event === 'lost') {
        soundEngine.playMiss();
      }

      for (let i = 0; i < 4; i++) {
        laneFlashRef.current[i] = Math.max(0, laneFlashRef.current[i] - dt);
      }

      const s = stateRef.current;
      setHud((prev) =>
        prev.hits === s.hits &&
        prev.hearts === s.hearts &&
        prev.combo === s.combo &&
        prev.score === s.score
          ? prev
          : {
              hits: s.hits,
              hearts: s.hearts,
              maxHearts: s.maxHearts,
              combo: s.combo,
              score: s.score,
            }
      );

      if ((s.status === 'won' || s.status === 'lost') && !finishedRef.current) {
        finishedRef.current = true;
        if (s.status === 'won') soundEngine.playShardFanfare();
        window.setTimeout(() => {
          onFinish({
            miniGameId: 'chimes',
            shardId: 'echo',
            won: s.status === 'won',
            score: s.score,
            shellsEarned: s.status === 'won' ? 3 : Math.floor(s.hits / 4),
            summary:
              s.status === 'won'
                ? `Played all ${CHIMES_TARGET_HITS} harbor wind-chime notes in harmony!`
                : `Caught ${s.hits}/${CHIMES_TARGET_HITS} chime notes before the melody faded.`,
          });
        }, 420);
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          ctx.fillStyle = '#131629';
          ctx.fillRect(0, 0, 320, 210);

          const laneW = 68;
          const startX = 24;
          const strikeY = Math.round(CHIMES_STRIKE_Y * 210);

          // 4 brass chime lanes
          for (let i = 0; i < 4; i++) {
            const lx = startX + i * laneW;
            ctx.fillStyle = laneFlashRef.current[i] > 0 ? '#2b3357' : '#1b2038';
            ctx.fillRect(lx + 4, 10, laneW - 8, 190);
            // Vertical chime string
            ctx.fillStyle = '#475075';
            ctx.fillRect(lx + laneW / 2 - 1, 10, 2, 190);
            // Target bell ring
            ctx.fillStyle = '#0d111f';
            ctx.fillRect(lx + 10, strikeY - 9, laneW - 20, 18);
            ctx.strokeStyle = LANE_META[i].color;
            ctx.lineWidth = 2;
            ctx.strokeRect(lx + 10, strikeY - 9, laneW - 20, 18);
            ctx.fillStyle = '#f4ead5';
            ctx.font = 'bold 10px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(LANE_META[i].key, lx + laneW / 2, strikeY + 4);
          }

          // Falling chime notes
          for (const note of s.notes) {
            const nx = startX + note.lane * laneW + laneW / 2;
            const ny = Math.round(note.y * 210);
            ctx.fillStyle = '#0d111f';
            ctx.fillRect(nx - 14, ny - 8, 28, 16);
            ctx.fillStyle = LANE_META[note.lane].color;
            ctx.fillRect(nx - 12, ny - 6, 24, 12);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(nx - 8, ny - 3, 16, 4);
          }
        }
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onFinish]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-pixel text-[#d4a65a]">
        <span className="font-mono-num text-[#ffc2dc]">
          NOTES: {hud.hits}/{CHIMES_TARGET_HITS}
        </span>
        <span className="font-mono-num text-[#e88a74]">
          HARMONY: {hud.hearts}/{hud.maxHearts}
        </span>
        <span className="font-mono-num text-[#fde08d]">
          SCORE: {hud.score} {hud.combo >= 3 ? `(${hud.combo}x)` : ''}
        </span>
      </div>

      <canvas
        ref={canvasRef}
        width={320}
        height={210}
        className="w-full aspect-[320/210] pixelated border-2 border-[#8a6c42] bg-[#131629]"
      />

      <div className="grid grid-cols-4 gap-2">
        {LANE_META.map((lane, i) => (
          <button
            key={lane.key}
            type="button"
            onClick={() => handlePluck(i as 0 | 1 | 2 | 3)}
            className="pixel-btn py-2.5 text-xs font-bold border-2 text-[#0e1726] cursor-pointer"
            style={{ backgroundColor: lane.color, borderColor: '#fff5cc' }}
          >
            CHIME [{lane.key}]
          </button>
        ))}
      </div>
    </div>
  );
};
