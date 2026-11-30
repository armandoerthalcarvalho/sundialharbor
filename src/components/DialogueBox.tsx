import React, { useEffect, useRef, useState } from 'react';
import { DialogueChoice, DialogueNode } from '../game/types';
import { NPCS } from '../game/worldData';
import { renderPortraitToCanvas } from '../game/pixelSprites';
import { soundEngine } from '../game/audio';

interface DialogueBoxProps {
  node: DialogueNode;
  playerShells: number;
  onSelectChoice: (choice: DialogueChoice) => void;
  onClose: () => void;
}

export const DialogueBox: React.FC<DialogueBoxProps> = ({
  node,
  playerShells,
  onSelectChoice,
  onClose,
}) => {
  const portraitRef = useRef<HTMLCanvasElement | null>(null);
  const [revealedCount, setRevealedCount] = useState(0);
  const speaker = NPCS.find((n) => n.id === node.speakerId) ?? NPCS[0];
  const fullText = node.text;
  const isFinished = revealedCount >= fullText.length;

  useEffect(() => {
    if (portraitRef.current) {
      renderPortraitToCanvas(portraitRef.current, node.speakerId);
    }
  }, [node.speakerId]);

  useEffect(() => {
    setRevealedCount(0);
    let idx = 0;
    const interval = window.setInterval(() => {
      idx += 2;
      if (idx >= fullText.length) {
        setRevealedCount(fullText.length);
        window.clearInterval(interval);
        return;
      }
      setRevealedCount(idx);
      if (idx % 6 === 0) {
        soundEngine.playVoiceBlip(speaker.voicePitch);
      }
    }, 24);

    return () => window.clearInterval(interval);
  }, [node.id, fullText, speaker.voicePitch]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (!isFinished && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        setRevealedCount(fullText.length);
        return;
      }
      if (isFinished) {
        if (e.key === 'Enter' && node.choices.length > 0) {
          const primary = node.choices[0];
          const locked = primary.requiresShells !== undefined && playerShells < primary.requiresShells;
          if (!locked) {
            e.preventDefault();
            soundEngine.playUiClick();
            onSelectChoice(primary);
            return;
          }
        }
        const num = Number(e.key);
        if (num >= 1 && num <= node.choices.length) {
          const choice = node.choices[num - 1];
          const locked = choice.requiresShells !== undefined && playerShells < choice.requiresShells;
          if (!locked) {
            e.preventDefault();
            soundEngine.playUiClick();
            onSelectChoice(choice);
          }
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFinished, fullText.length, node.choices, playerShells, onSelectChoice, onClose]);

  return (
    <div
      className="fixed inset-0 z-30 flex items-end justify-center p-4 md:p-8 pointer-events-auto bg-[#070c16]/48"
      role="dialog"
      aria-modal="true"
      aria-label={`Dialogue with ${speaker.name}`}
    >
      <div className="pixel-panel w-full max-w-3xl p-4 md:p-6">
        <div className="flex flex-col sm:flex-row gap-4 md:gap-5 items-start">
          {/* Pixel Portrait Frame */}
          <div className="shrink-0 flex sm:flex-col items-center gap-3 sm:gap-2">
            <div
              className="w-20 h-20 md:w-24 md:h-24 border-2 border-[#d4a65a] bg-[#0e1726] p-1"
              style={{ boxShadow: 'inset 0 0 0 2px #09101c' }}
            >
              <canvas
                ref={portraitRef}
                width={32}
                height={32}
                className="w-full h-full pixelated block"
                aria-label={`${speaker.name} portrait`}
              />
            </div>
            <div className="sm:text-center">
              <div className="font-pixel text-xs md:text-sm font-bold text-[#fde08d]">
                {speaker.name}
              </div>
              <div className="text-xs text-[#a9bbd4]">{speaker.role}</div>
            </div>
          </div>

          {/* Dialogue Prose & Interactive Choices */}
          <div className="flex-1 min-w-0 w-full">
            <div
              onClick={() => {
                if (!isFinished) setRevealedCount(fullText.length);
              }}
              className="min-h-[84px] text-sm md:text-base leading-relaxed text-[#f4ead5] cursor-pointer"
            >
              {fullText.slice(0, revealedCount)}
              {!isFinished && (
                <span className="inline-block w-2 h-4 ml-1 bg-[#f5b041] align-middle" />
              )}
            </div>

            {!isFinished ? (
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setRevealedCount(fullText.length)}
                  className="pixel-btn px-3 py-1.5 text-xs text-[#fde08d] bg-[#1e2f4a] border-2 border-[#8a6c42] hover:bg-[#2a4163] cursor-pointer"
                >
                  Skip Text [Space]
                </button>
              </div>
            ) : (
              <div className="mt-4 flex flex-col gap-2">
                {node.choices.map((choice, idx) => {
                  const locked =
                    choice.requiresShells !== undefined && playerShells < choice.requiresShells;
                  return (
                    <button
                      key={`${node.id}-choice-${idx}`}
                      type="button"
                      disabled={locked}
                      onClick={() => {
                        soundEngine.playUiClick();
                        onSelectChoice(choice);
                      }}
                      className={`text-left px-3.5 py-2.5 border-2 transition-colors flex items-center justify-between gap-3 ${
                        locked
                          ? 'bg-[#121c2b] border-[#2d3b52] text-[#6d7f99] cursor-not-allowed'
                          : idx === 0
                          ? 'bg-[#243959] hover:bg-[#314d75] border-[#f5b041] text-[#fff6df] cursor-pointer'
                          : 'bg-[#18263b] hover:bg-[#223552] border-[#617899] text-[#e6dbc5] cursor-pointer'
                      }`}
                    >
                      <span className="text-sm font-semibold flex items-center gap-2.5">
                        <span
                          className={`inline-flex items-center justify-center w-5 h-5 font-pixel text-[11px] shrink-0 border ${
                            locked
                              ? 'bg-[#0e1726] border-[#2d3b52] text-[#5e718c]'
                              : idx === 0
                              ? 'bg-[#f5b041] border-[#fff3c4] text-[#0e1726] font-bold'
                              : 'bg-[#0e1726] border-[#8a6c42] text-[#fde08d]'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span>{choice.label}</span>
                      </span>
                      {locked && choice.disabledReason && (
                        <span className="text-xs text-[#e88a74] shrink-0">
                          {choice.disabledReason}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
