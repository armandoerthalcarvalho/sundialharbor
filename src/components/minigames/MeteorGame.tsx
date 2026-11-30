import React, { useEffect, useRef, useState } from 'react';
import {
  createMeteorState,
  METEOR_ARENA_H,
  METEOR_ARENA_W,
  METEOR_TARGET_STARS,
  MeteorState,
  stepMeteorState,
} from '../../game/minigameLogic';
import { clampDt } from '../../game/physics';
import { soundEngine } from '../../game/audio';
import { MiniGameResult } from '../../game/types';

interface MeteorGameProps {
  hasCharm: boolean;
  onFinish: (result: MiniGameResult) => void;
  onCancel: () => void;
}

export const MeteorGame: React.FC<MeteorGameProps> = ({ hasCharm, onFinish, onCancel }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<MeteorState>(createMeteorState(hasCharm));
  const keysRef = useRef<Set<string>>(new Set());
  const pointerTargetXRef = useRef<number | null>(null);
  const hitFlashRef = useRef(0);
  const finishedRef = useRef(false);

  const [hud, setHud] = useState({
    stars: 0,
    hearts: stateRef.current.hearts,
    maxHearts: stateRef.current.maxHearts,
    combo: 0,
    score: 0,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        e.preventDefault();
        onCancel();
        return;
      }
      if (['a', 'd', 'arrowleft', 'arrowright'].includes(k)) {
        e.preventDefault();
        pointerTargetXRef.current = null;
        keysRef.current.add(k);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    const onBlur = () => {
      keysRef.current.clear();
      pointerTargetXRef.current = null;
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

    // Deterministic static starfield for cliff sky
    const bgStars = Array.from({ length: 34 }, (_, i) => ({
      x: (i * 53 + 17) % METEOR_ARENA_W,
      y: (i * 37 + 11) % (METEOR_ARENA_H - 36),
      phase: i * 0.7,
    }));

    const loop = (now: number) => {
      const dt = clampDt((now - last) / 1000);
      last = now;
      time += dt;
      hitFlashRef.current = Math.max(0, hitFlashRef.current - dt);

      let dir = 0;
      if (keysRef.current.has('a') || keysRef.current.has('arrowleft')) dir -= 1;
      if (keysRef.current.has('d') || keysRef.current.has('arrowright')) dir += 1;
      if (dir === 0 && pointerTargetXRef.current !== null) {
        const diff = pointerTargetXRef.current - stateRef.current.playerX;
        if (Math.abs(diff) > 3) {
          dir = Math.max(-1, Math.min(1, diff / 22));
        }
      }

      const step = stepMeteorState(stateRef.current, dt, dir);
      stateRef.current = step.next;

      for (const ev of step.events) {
        if (ev === 'star') soundEngine.playHitPerfect();
        if (ev === 'hit') {
          soundEngine.playMiss();
          hitFlashRef.current = 0.25;
        }
      }

      const s = stateRef.current;
      setHud((prev) =>
        prev.stars === s.starsCaught &&
        prev.hearts === s.hearts &&
        prev.combo === s.combo &&
        prev.score === s.score
          ? prev
          : {
              stars: s.starsCaught,
              hearts: s.hearts,
              maxHearts: s.maxHearts,
              combo: s.combo,
              score: s.score,
            }
      );

      if ((s.status === 'won' || s.status === 'lost') && !finishedRef.current) {
        finishedRef.current = true;
        if (s.status === 'won') soundEngine.playShardFanfare();
        else soundEngine.playMiss();
        window.setTimeout(() => {
          onFinish({
            miniGameId: 'meteor',
            shardId: 'star',
            won: s.status === 'won',
            score: s.score,
            shellsEarned: s.status === 'won' ? 3 : Math.floor(s.starsCaught / 5),
            summary:
              s.status === 'won'
                ? `Gathered ${METEOR_TARGET_STARS} Star Sparks from the cliff meteor shower!`
                : `Caught ${s.starsCaught}/${METEOR_TARGET_STARS} Star Sparks before the Fog Wisps overwhelmed you.`,
          });
        }, 420);
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          // Deep starry cliff sky
          ctx.fillStyle = '#0c1326';
          ctx.fillRect(0, 0, METEOR_ARENA_W, METEOR_ARENA_H);

          // Twinkling stars
          for (const st of bgStars) {
            const bright = Math.sin(time * 2.5 + st.phase) > 0.2;
            ctx.fillStyle = bright ? '#d9e5ff' : '#4a5f85';
            ctx.fillRect(st.x, st.y, 2, 2);
          }

          // Distant cliff silhouette at bottom
          ctx.fillStyle = '#1a2640';
          ctx.fillRect(0, METEOR_ARENA_H - 18, METEOR_ARENA_W, 18);
          ctx.fillStyle = '#293959';
          ctx.fillRect(0, METEOR_ARENA_H - 18, METEOR_ARENA_W, 3);

          // Falling orbs with telegraph tails
          for (const orb of s.orbs) {
            const ox = Math.round(orb.x);
            const oy = Math.round(orb.y);
            if (orb.kind === 'star') {
              // Golden starlight trail
              ctx.fillStyle = 'rgba(253, 224, 141, 0.35)';
              ctx.fillRect(ox - 2, oy - 16, 4, 12);
              // Pixel 4-point star
              ctx.fillStyle = '#0a111d';
              ctx.fillRect(ox - 6, oy - 6, 12, 12);
              ctx.fillStyle = '#f5b041';
              ctx.fillRect(ox - 5, oy - 2, 10, 4);
              ctx.fillRect(ox - 2, oy - 5, 4, 10);
              ctx.fillStyle = '#fff9db';
              ctx.fillRect(ox - 2, oy - 2, 4, 4);
            } else {
              // Purple fog wisp hazard with ominous trail
              ctx.fillStyle = 'rgba(155, 89, 182, 0.35)';
              ctx.fillRect(ox - 3, oy - 14, 6, 10);
              ctx.fillStyle = '#0a111d';
              ctx.fillRect(ox - 7, oy - 7, 14, 14);
              ctx.fillStyle = '#8e44ad';
              ctx.fillRect(ox - 6, oy - 5, 12, 10);
              ctx.fillStyle = '#d2a8ff';
              ctx.fillRect(ox - 3, oy - 2, 2, 2);
              ctx.fillRect(ox + 1, oy - 2, 2, 2);
            }
          }

          // Player Star-Net basket
          const blink = s.invulnTimer > 0 && Math.floor(time * 18) % 2 === 0;
          if (!blink) {
            const bx = Math.round(s.playerX - s.playerW / 2);
            const by = METEOR_ARENA_H - 28;
            ctx.fillStyle = '#0a111d';
            ctx.fillRect(bx - 2, by - 2, s.playerW + 4, 14);
            ctx.fillStyle = '#d4a65a';
            ctx.fillRect(bx, by, s.playerW, 4);
            ctx.fillStyle = '#5bc0be';
            ctx.fillRect(bx + 3, by + 4, s.playerW - 6, 6);
            ctx.fillStyle = '#fff3c4';
            ctx.fillRect(bx + 4, by + 1, s.playerW - 8, 2);
          }

          if (hitFlashRef.current > 0) {
            ctx.strokeStyle = '#e85d4a';
            ctx.lineWidth = 6;
            ctx.strokeRect(3, 3, METEOR_ARENA_W - 6, METEOR_ARENA_H - 6);
          }
        }
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onFinish]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const normX = (e.clientX - rect.left) / rect.width;
    pointerTargetXRef.current = normX * METEOR_ARENA_W;
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-pixel text-[#d4a65a]">
        <span className="font-mono-num">
          STARS: {hud.stars}/{METEOR_TARGET_STARS}
        </span>
        <span className="font-mono-num text-[#e88a74]">
          HEARTS: {hud.hearts}/{hud.maxHearts}
        </span>
        <span className="font-mono-num text-[#fde08d]">
          SCORE: {hud.score} {hud.combo >= 3 ? `(${hud.combo}x)` : ''}
        </span>
      </div>

      <canvas
        ref={canvasRef}
        width={METEOR_ARENA_W}
        height={METEOR_ARENA_H}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerMove}
        className="w-full aspect-[320/220] pixelated border-2 border-[#8a6c42] bg-[#0c1326] cursor-ew-resize touch-none"
      />

      <p className="text-xs text-[#c4d1e3]">
        Move with <strong className="text-[#fde08d]">A / D</strong>,{' '}
        <strong className="text-[#fde08d]">Arrow Keys</strong>, or your pointer. Catch golden Star Sparks and dodge purple Fog Wisps!
      </p>
    </div>
  );
};
