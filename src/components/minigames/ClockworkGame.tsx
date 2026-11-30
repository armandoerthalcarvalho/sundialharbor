import React, { useEffect, useRef, useState } from 'react';
import {
  attemptGearLock,
  ClockworkState,
  createClockworkState,
  stepClockworkState,
} from '../../game/minigameLogic';
import { clampDt } from '../../game/physics';
import { soundEngine } from '../../game/audio';
import { MiniGameResult } from '../../game/types';

interface ClockworkGameProps {
  hasCharm: boolean;
  onFinish: (result: MiniGameResult) => void;
  onCancel: () => void;
}

export const ClockworkGame: React.FC<ClockworkGameProps> = ({ hasCharm, onFinish, onCancel }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<ClockworkState>(createClockworkState(hasCharm));
  const flashTimerRef = useRef(0);
  const flashColorRef = useRef('#fde08d');
  const finishedRef = useRef(false);

  const [hud, setHud] = useState({
    lockedCount: 0,
    attemptsLeft: stateRef.current.attemptsLeft,
    maxAttempts: stateRef.current.maxAttempts,
    score: 0,
    feedback: 'none' as ClockworkState['lastFeedback'],
  });

  const handleLockAction = () => {
    const res = attemptGearLock(stateRef.current);
    stateRef.current = res.next;

    if (res.result === 'perfect' || res.result === 'won') {
      soundEngine.playHitPerfect();
      flashColorRef.current = '#fde08d';
      flashTimerRef.current = 0.22;
    } else if (res.result === 'good') {
      soundEngine.playHitGood();
      flashColorRef.current = '#7be3b5';
      flashTimerRef.current = 0.18;
    } else {
      soundEngine.playMiss();
      flashColorRef.current = '#e85d4a';
      flashTimerRef.current = 0.25;
    }

    const s = stateRef.current;
    setHud({
      lockedCount: s.rings.filter((r) => r.locked).length,
      attemptsLeft: s.attemptsLeft,
      maxAttempts: s.maxAttempts,
      score: s.score,
      feedback: s.lastFeedback,
    });

    if ((s.status === 'won' || s.status === 'lost') && !finishedRef.current) {
      finishedRef.current = true;
      if (s.status === 'won') soundEngine.playShardFanfare();
      window.setTimeout(() => {
        onFinish({
          miniGameId: 'clockwork',
          shardId: 'brass',
          won: s.status === 'won',
          score: s.score,
          shellsEarned: s.status === 'won' ? 3 : 0,
          summary:
            s.status === 'won'
              ? 'All three brass sundial rings clicked into perfect harmonic alignment!'
              : 'The gear tension slipped before all three rings could lock.',
        });
      }, 420);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
        return;
      }
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
        e.preventDefault();
        handleLockAction();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = clampDt((now - last) / 1000);
      last = now;

      stateRef.current = stepClockworkState(stateRef.current, dt);
      flashTimerRef.current = Math.max(0, flashTimerRef.current - dt);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const s = stateRef.current;
          ctx.imageSmoothingEnabled = false;
          ctx.fillStyle = '#121c2e';
          ctx.fillRect(0, 0, 320, 210);

          // Decorative blueprint grid
          ctx.strokeStyle = '#1c2b45';
          ctx.lineWidth = 1;
          for (let x = 0; x < 320; x += 16) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, 210);
            ctx.stroke();
          }
          for (let y = 0; y < 210; y += 16) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(320, y);
            ctx.stroke();
          }

          const cx = 160;
          const cy = 106;
          const radii = [82, 58, 34];

          s.rings.forEach((ring, idx) => {
            const r = radii[idx];
            const isActive = idx === s.activeRing && s.status === 'playing';

            // Base brass ring track
            ctx.strokeStyle = ring.locked ? '#7be3b5' : isActive ? '#52688a' : '#26354d';
            ctx.lineWidth = 10;
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.stroke();

            // Target notch arc
            ctx.strokeStyle = ring.locked ? '#a8ffdb' : isActive ? '#f5b041' : '#8a6c42';
            ctx.lineWidth = 12;
            ctx.beginPath();
            ctx.arc(
              cx,
              cy,
              r,
              ring.targetAngle - ring.tolerance,
              ring.targetAngle + ring.tolerance
            );
            ctx.stroke();

            // Rotating brass key pin
            const px = cx + Math.cos(ring.angle) * r;
            const py = cy + Math.sin(ring.angle) * r;
            ctx.fillStyle = '#0c1524';
            ctx.fillRect(Math.round(px - 6), Math.round(py - 6), 12, 12);
            ctx.fillStyle = ring.locked ? '#7be3b5' : isActive ? '#fff3c4' : '#94a7c4';
            ctx.fillRect(Math.round(px - 4), Math.round(py - 4), 8, 8);
          });

          // Center Sundial Core jewel
          ctx.fillStyle = '#0c1524';
          ctx.beginPath();
          ctx.arc(cx, cy, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = s.status === 'won' ? '#fde08d' : '#d49a3a';
          ctx.beginPath();
          ctx.arc(cx, cy, 10, 0, Math.PI * 2);
          ctx.fill();

          // Hit/miss flash border
          if (flashTimerRef.current > 0) {
            ctx.strokeStyle = flashColorRef.current;
            ctx.lineWidth = 5;
            ctx.strokeRect(3, 3, 314, 204);
          }
        }
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-pixel text-[#d4a65a]">
        <span className="font-mono-num">RINGS LOCKED: {hud.lockedCount}/3</span>
        <span className="font-mono-num text-[#e88a74]">
          ATTEMPTS: {hud.attemptsLeft}/{hud.maxAttempts}
        </span>
        <span className="font-mono-num text-[#fde08d]">SCORE: {hud.score}</span>
      </div>

      <canvas
        ref={canvasRef}
        width={320}
        height={210}
        onClick={handleLockAction}
        className="w-full aspect-[320/210] pixelated border-2 border-[#8a6c42] bg-[#121c2e] cursor-pointer"
      />

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-[#c4d1e3]">
          Press <strong className="text-[#fde08d]">Space</strong> or click{' '}
          <strong className="text-[#fde08d]">Lock Ring</strong> when the bright pin crosses the golden notch.
          {hud.feedback === 'perfect' && <span className="text-[#fde08d] ml-2 font-bold">PERFECT!</span>}
          {hud.feedback === 'good' && <span className="text-[#7be3b5] ml-2 font-bold">LOCKED!</span>}
          {hud.feedback === 'miss' && <span className="text-[#e88a74] ml-2 font-bold">SLIPPED!</span>}
        </p>
        <button
          type="button"
          onClick={handleLockAction}
          className="pixel-btn px-4 py-2 text-xs font-bold bg-[#f5b041] hover:bg-[#ffc45e] text-[#0e1726] border-2 border-[#fff3c4] cursor-pointer shrink-0"
        >
          LOCK RING
        </button>
      </div>
    </div>
  );
};
