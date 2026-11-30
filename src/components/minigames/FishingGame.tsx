import React, { useEffect, useRef, useState } from 'react';
import {
  createFishingState,
  FISHING_TARGET_CATCHES,
  FishingState,
  stepFishingState,
  triggerFishingHook,
} from '../../game/minigameLogic';
import { clampDt } from '../../game/physics';
import { soundEngine } from '../../game/audio';
import { MiniGameResult } from '../../game/types';

interface FishingGameProps {
  hasCharm: boolean;
  onFinish: (result: MiniGameResult) => void;
  onCancel: () => void;
}

export const FishingGame: React.FC<FishingGameProps> = ({ hasCharm, onFinish, onCancel }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<FishingState>(createFishingState(hasCharm));
  const holdingRef = useRef(false);
  const finishedRef = useRef(false);
  const [hud, setHud] = useState({
    catches: 0,
    misses: 0,
    maxMisses: stateRef.current.maxMisses,
    phase: stateRef.current.phase,
    score: 0,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
        return;
      }
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        e.preventDefault();
        if (!e.repeat) {
          const s = stateRef.current;
          if (s.phase === 'waiting' || s.phase === 'bite') {
            const res = triggerFishingHook(s);
            stateRef.current = res.next;
            if (res.event === 'hooked') soundEngine.playHitPerfect();
            if (res.event === 'early_miss') soundEngine.playMiss();
          }
        }
        holdingRef.current = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        holdingRef.current = false;
      }
    };
    const onBlur = () => {
      holdingRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [onCancel]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let time = 0;

    const loop = (now: number) => {
      const dt = clampDt((now - last) / 1000);
      last = now;
      time += dt;

      const step = stepFishingState(stateRef.current, dt, holdingRef.current);
      stateRef.current = step.next;

      if (step.event === 'bite_start') soundEngine.playSplash();
      else if (step.event === 'fish_caught') soundEngine.playHitPerfect();
      else if (step.event === 'bite_missed' || step.event === 'line_snapped') soundEngine.playMiss();

      const s = stateRef.current;
      setHud((prev) =>
        prev.catches === s.catches &&
        prev.misses === s.misses &&
        prev.phase === s.phase &&
        prev.score === s.score
          ? prev
          : {
              catches: s.catches,
              misses: s.misses,
              maxMisses: s.maxMisses,
              phase: s.phase,
              score: s.score,
            }
      );

      if ((s.phase === 'won' || s.phase === 'lost') && !finishedRef.current) {
        finishedRef.current = true;
        if (s.phase === 'won') soundEngine.playShardFanfare();
        else soundEngine.playMiss();
        window.setTimeout(() => {
          onFinish({
            miniGameId: 'fishing',
            shardId: 'tide',
            won: s.phase === 'won',
            score: s.score,
            shellsEarned: s.phase === 'won' ? 3 : Math.min(1, s.catches),
            summary:
              s.phase === 'won'
                ? `Reeled in ${FISHING_TARGET_CATCHES} silver tide-fish with a steady hand!`
                : `Caught ${s.catches}/${FISHING_TARGET_CATCHES} fish before the line snapped.`,
          });
        }, 420);
      }

      // Render crisp pixel fishing canvas (320x210)
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          // Twilight sky & sea
          ctx.fillStyle = '#102138';
          ctx.fillRect(0, 0, 320, 90);
          ctx.fillStyle = '#183759';
          ctx.fillRect(0, 90, 320, 120);

          // Water wave shimmer lines
          ctx.fillStyle = '#295782';
          for (let i = 0; i < 10; i++) {
            const wx = ((i * 42 + Math.floor(time * 22)) % 340) - 20;
            const wy = 100 + (i % 5) * 20;
            ctx.fillRect(wx, wy, 22, 2);
          }

          // Wooden pier deck on left
          ctx.fillStyle = '#5e3c27';
          ctx.fillRect(0, 74, 88, 16);
          ctx.fillStyle = '#80553a';
          ctx.fillRect(0, 74, 88, 6);
          // Fishing rod & line
          ctx.strokeStyle = '#c49052';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(56, 74);
          ctx.lineTo(132, 34);
          ctx.stroke();

          // Bobber position
          const bobX = 140;
          const bobY =
            s.phase === 'bite'
              ? 124 + Math.sin(time * 36) * 4
              : s.phase === 'reeling'
              ? 122 + Math.sin(time * 18) * 2
              : 112 + Math.sin(time * 3.5) * 3;

          ctx.strokeStyle = '#d9e8f5';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(132, 34);
          ctx.lineTo(bobX, bobY);
          ctx.stroke();

          // Bobber sprite
          ctx.fillStyle = '#0d1522';
          ctx.fillRect(bobX - 5, Math.round(bobY) - 5, 10, 10);
          ctx.fillStyle = '#e85d4a';
          ctx.fillRect(bobX - 4, Math.round(bobY) - 4, 8, 4);
          ctx.fillStyle = '#f7ecd4';
          ctx.fillRect(bobX - 4, Math.round(bobY), 8, 4);

          // Bite telegraph splash ring!
          if (s.phase === 'bite') {
            const r = 10 + Math.sin(time * 24) * 5;
            ctx.strokeStyle = '#fde08d';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(bobX, bobY + 2, r, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = '#0e1726';
            ctx.fillRect(bobX - 28, bobY - 34, 56, 18);
            ctx.strokeStyle = '#f5b041';
            ctx.strokeRect(bobX - 28, bobY - 34, 56, 18);
            ctx.fillStyle = '#fff3c4';
            ctx.font = 'bold 10px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('STRIKE!', bobX, bobY - 22);
          } else if (s.phase === 'waiting') {
            ctx.fillStyle = '#a8c6e0';
            ctx.font = 'bold 10px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('Wait for a bite...', 120, 178);
          } else if (s.phase === 'caught_pause') {
            ctx.fillStyle = '#7be3b5';
            ctx.font = 'bold 12px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('TIDE-FISH CAUGHT!', 120, 175);
          }

          // Vertical Reel Track on right side
          const trackX = 228;
          const trackY = 20;
          const trackW = 28;
          const trackH = 170;

          ctx.fillStyle = '#0c1524';
          ctx.fillRect(trackX - 3, trackY - 3, trackW + 6, trackH + 6);
          ctx.fillStyle = '#1b3554';
          ctx.fillRect(trackX, trackY, trackW, trackH);

          // Catch green zone bar (0 = bottom, 1 = top)
          const barHpx = Math.round(s.barHeight * trackH);
          const barCenterY = trackY + trackH - s.barPos * trackH;
          const barTopY = Math.round(barCenterY - barHpx / 2);
          ctx.fillStyle = s.phase === 'reeling' ? '#3cb371' : '#2c5448';
          ctx.fillRect(trackX + 2, barTopY, trackW - 4, barHpx);
          ctx.fillStyle = '#7be3b5';
          ctx.fillRect(trackX + 4, barTopY + 2, 4, Math.max(4, barHpx - 4));

          // Silver Tide-Fish pixel icon inside track
          const fishY = Math.round(trackY + trackH - s.fishPos * trackH);
          ctx.fillStyle = '#0e1726';
          ctx.fillRect(trackX + 5, fishY - 6, 18, 12);
          ctx.fillStyle = '#9be7e5';
          ctx.fillRect(trackX + 7, fishY - 4, 12, 8);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(trackX + 9, fishY - 2, 4, 2);
          ctx.fillStyle = '#5bc0be';
          ctx.fillRect(trackX + 18, fishY - 5, 4, 10);

          // Catch progress bar (to the right of track)
          const progX = 268;
          ctx.fillStyle = '#0c1524';
          ctx.fillRect(progX - 2, trackY - 2, 14, trackH + 4);
          ctx.fillStyle = '#1c2a40';
          ctx.fillRect(progX, trackY, 10, trackH);
          const fillH = Math.round(s.catchProgress * trackH);
          ctx.fillStyle = '#f5b041';
          ctx.fillRect(progX, trackY + trackH - fillH, 10, fillH);

          // Tension danger bar (far right)
          const tenX = 288;
          ctx.fillStyle = '#0c1524';
          ctx.fillRect(tenX - 2, trackY - 2, 14, trackH + 4);
          ctx.fillStyle = '#1c2a40';
          ctx.fillRect(tenX, trackY, 10, trackH);
          const tenH = Math.round(s.tensionDanger * trackH);
          ctx.fillStyle = '#e85d4a';
          ctx.fillRect(tenX, trackY + trackH - tenH, 10, tenH);
        }
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onFinish]);

  const handlePointerDown = () => {
    const s = stateRef.current;
    if (s.phase === 'waiting' || s.phase === 'bite') {
      const res = triggerFishingHook(s);
      stateRef.current = res.next;
      if (res.event === 'hooked') soundEngine.playHitPerfect();
      if (res.event === 'early_miss') soundEngine.playMiss();
    }
    holdingRef.current = true;
  };

  const handlePointerUp = () => {
    holdingRef.current = false;
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-pixel text-[#d4a65a]">
        <span className="font-mono-num">
          CAUGHT: {hud.catches}/{FISHING_TARGET_CATCHES}
        </span>
        <span className="font-mono-num text-[#e88a74]">
          LINE LIVES: {Math.max(0, hud.maxMisses - hud.misses)}/{hud.maxMisses}
        </span>
        <span className="font-mono-num text-[#fde08d]">SCORE: {hud.score}</span>
      </div>

      <canvas
        ref={canvasRef}
        width={320}
        height={210}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="w-full aspect-[320/210] pixelated border-2 border-[#8a6c42] bg-[#0e1726] cursor-pointer touch-none"
      />

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-[#c4d1e3]">
          Press <strong className="text-[#fde08d]">Space</strong> or{' '}
          <strong className="text-[#fde08d]">Hold Reel</strong> on strike, then keep the fish inside the green bar.
        </p>
        <button
          type="button"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="pixel-btn px-4 py-2 text-xs font-bold bg-[#5bc0be] hover:bg-[#7ad4d2] text-[#0e1726] border-2 border-[#d4f7f6] cursor-pointer shrink-0 select-none"
        >
          {hud.phase === 'bite' ? 'STRIKE!' : hud.phase === 'reeling' ? 'HOLD REEL' : 'CAST / REEL'}
        </button>
      </div>
    </div>
  );
};
