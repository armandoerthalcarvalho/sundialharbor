import React, { useEffect, useRef, useState } from 'react';
import {
  createForgeState,
  FORGE_TARGET_STRIKES,
  ForgeState,
  stepForgeState,
  strikeForgeAnvil,
} from '../../game/minigameLogic';
import { clampDt } from '../../game/physics';
import { soundEngine } from '../../game/audio';
import { MiniGameResult } from '../../game/types';

interface ForgeGameProps {
  hasCharm: boolean;
  onFinish: (result: MiniGameResult) => void;
  onCancel: () => void;
}

export const ForgeGame: React.FC<ForgeGameProps> = ({ hasCharm, onFinish, onCancel }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<ForgeState>(createForgeState(hasCharm));
  const flashRef = useRef({ timer: 0, color: '#fde08d' });
  const sparksRef = useRef<{ x: number; y: number; vx: number; vy: number; life: number }[]>([]);
  const finishedRef = useRef(false);

  const [hud, setHud] = useState({
    strikes: 0,
    missesLeft: stateRef.current.missesLeft,
    maxMisses: stateRef.current.maxMisses,
    score: 0,
    feedback: 'none' as ForgeState['lastFeedback'],
  });

  const handleStrike = () => {
    const res = strikeForgeAnvil(stateRef.current, hasCharm);
    stateRef.current = res.next;

    if (res.result === 'perfect' || res.result === 'won') {
      soundEngine.playHitPerfect();
      flashRef.current = { timer: 0.22, color: '#fde08d' };
      for (let i = 0; i < 18; i++) {
        sparksRef.current.push({
          x: 160,
          y: 112,
          vx: (Math.random() - 0.5) * 180,
          vy: -40 - Math.random() * 110,
          life: 0.45 + Math.random() * 0.25,
        });
      }
    } else if (res.result === 'good') {
      soundEngine.playHitGood();
      flashRef.current = { timer: 0.18, color: '#7be3b5' };
      for (let i = 0; i < 10; i++) {
        sparksRef.current.push({
          x: 160,
          y: 112,
          vx: (Math.random() - 0.5) * 140,
          vy: -30 - Math.random() * 80,
          life: 0.35 + Math.random() * 0.2,
        });
      }
    } else {
      soundEngine.playMiss();
      flashRef.current = { timer: 0.25, color: '#e85d4a' };
    }

    const s = stateRef.current;
    setHud({
      strikes: s.strikes,
      missesLeft: s.missesLeft,
      maxMisses: s.maxMisses,
      score: s.score,
      feedback: s.lastFeedback,
    });

    if ((s.status === 'won' || s.status === 'lost') && !finishedRef.current) {
      finishedRef.current = true;
      if (s.status === 'won') soundEngine.playShardFanfare();
      window.setTimeout(() => {
        onFinish({
          miniGameId: 'forge',
          shardId: 'forge',
          won: s.status === 'won',
          score: s.score,
          shellsEarned: s.status === 'won' ? 3 : Math.floor(s.strikes / 2),
          summary:
            s.status === 'won'
              ? `Tempered the bronze lighthouse bell with ${FORGE_TARGET_STRIKES} ringing strikes!`
              : `Landed ${s.strikes}/${FORGE_TARGET_STRIKES} strikes before the bronze cooled.`,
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
        handleStrike();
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

      stateRef.current = stepForgeState(stateRef.current, dt);
      flashRef.current.timer = Math.max(0, flashRef.current.timer - dt);
      sparksRef.current = sparksRef.current
        .map((sp) => ({
          ...sp,
          x: sp.x + sp.vx * dt,
          y: sp.y + sp.vy * dt,
          vy: sp.vy + 220 * dt,
          life: sp.life - dt,
        }))
        .filter((sp) => sp.life > 0);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const s = stateRef.current;
          ctx.imageSmoothingEnabled = false;
          // Warm glowing forge background
          ctx.fillStyle = '#1a1216';
          ctx.fillRect(0, 0, 320, 210);
          ctx.fillStyle = '#2e1b18';
          ctx.fillRect(0, 128, 320, 82);

          // Glowing coals behind anvil
          ctx.fillStyle = '#732619';
          ctx.fillRect(72, 114, 176, 16);
          ctx.fillStyle = '#d95326';
          ctx.fillRect(88, 118, 144, 10);

          // Heavy pixel iron anvil
          ctx.fillStyle = '#0c1017';
          ctx.fillRect(92, 114, 136, 22);
          ctx.fillRect(120, 136, 80, 26);
          ctx.fillStyle = '#4f5c70';
          ctx.fillRect(96, 117, 128, 15);
          ctx.fillStyle = '#7889a3';
          ctx.fillRect(100, 118, 120, 4);
          ctx.fillStyle = '#384252';
          ctx.fillRect(124, 136, 72, 22);

          // Glowing bronze bell casting on anvil
          ctx.fillStyle = '#e86f38';
          ctx.fillRect(130, 96, 60, 20);
          ctx.fillStyle = '#f5b041';
          ctx.fillRect(136, 98, 48, 14);
          ctx.fillStyle = '#fff3c4';
          ctx.fillRect(144, 100, 32, 6);

          // Hammer Timing Bar at top
          const barX = 28;
          const barY = 34;
          const barW = 264;
          const barH = 26;
          ctx.fillStyle = '#0c1017';
          ctx.fillRect(barX - 3, barY - 3, barW + 6, barH + 6);
          ctx.fillStyle = '#242b38';
          ctx.fillRect(barX, barY, barW, barH);

          // Sweet spot heated amber zone
          const swLeft = Math.round(barX + (s.sweetCenter - s.sweetHalfWidth) * barW);
          const swWidth = Math.round(s.sweetHalfWidth * 2 * barW);
          ctx.fillStyle = '#f08c3a';
          ctx.fillRect(swLeft, barY + 2, swWidth, barH - 4);
          // Perfect inner gold core
          const pLeft = Math.round(barX + (s.sweetCenter - s.sweetHalfWidth * 0.4) * barW);
          const pWidth = Math.round(s.sweetHalfWidth * 0.8 * barW);
          ctx.fillStyle = '#fff2b2';
          ctx.fillRect(pLeft, barY + 2, pWidth, barH - 4);

          // Sweeping steel hammer pointer
          const curX = Math.round(barX + s.cursor * barW);
          ctx.fillStyle = '#0c1017';
          ctx.fillRect(curX - 5, barY - 7, 10, barH + 14);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(curX - 3, barY - 5, 6, barH + 10);

          // Forge sparks
          for (const sp of sparksRef.current) {
            ctx.fillStyle = sp.life > 0.25 ? '#fff5cc' : '#f08c3a';
            ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 3, 3);
          }

          if (flashRef.current.timer > 0) {
            ctx.strokeStyle = flashRef.current.color;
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
        <span className="font-mono-num text-[#ffd099]">
          TEMPERED: {hud.strikes}/{FORGE_TARGET_STRIKES}
        </span>
        <span className="font-mono-num text-[#e88a74]">
          COALS LEFT: {hud.missesLeft}/{hud.maxMisses}
        </span>
        <span className="font-mono-num text-[#fde08d]">SCORE: {hud.score}</span>
      </div>

      <canvas
        ref={canvasRef}
        width={320}
        height={210}
        onClick={handleStrike}
        className="w-full aspect-[320/210] pixelated border-2 border-[#8a6c42] bg-[#1a1216] cursor-pointer"
      />

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-[#c4d1e3]">
          Press <strong className="text-[#fde08d]">Space</strong> or click{' '}
          <strong className="text-[#fde08d]">Strike Anvil</strong> inside the glowing orange zone.
          {hud.feedback === 'perfect' && <span className="text-[#fde08d] ml-2 font-bold">CLANG! PERFECT!</span>}
          {hud.feedback === 'good' && <span className="text-[#7be3b5] ml-2 font-bold">SOLID STRIKE!</span>}
          {hud.feedback === 'miss' && <span className="text-[#e88a74] ml-2 font-bold">GLANCED OFF!</span>}
        </p>
        <button
          type="button"
          onClick={handleStrike}
          className="pixel-btn px-4 py-2 text-xs font-bold bg-[#f08c3a] hover:bg-[#ffa557] text-[#0e1726] border-2 border-[#fff0b3] cursor-pointer shrink-0"
        >
          STRIKE ANVIL
        </button>
      </div>
    </div>
  );
};
