import React from 'react';
import { PixelMoleSprite, PixelStarBurst } from './PixelSprites';

export interface HitEffectState {
  holeIndex: number;
  key: number;
}

interface GameBoardProps {
  isPlaying: boolean;
  activeHole: number | null;
  hitHole: number | null;
  hitEffect: HitEffectState | null;
  onWhackHole: (index: number) => void;
}

const HOLE_INDICES = [0, 1, 2, 3, 4, 5, 6, 7, 8];

export const GameBoard: React.FC<GameBoardProps> = ({
  isPlaying,
  activeHole,
  hitHole,
  hitEffect,
  onWhackHole,
}) => {
  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>, index: number) => {
    if (!isPlaying) return;
    e.preventDefault();
    onWhackHole(index);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!isPlaying) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onWhackHole(index);
    }
  };

  return (
    <div
      className="pixel-grass-arena relative rounded-sm p-4 sm:p-6 select-none"
      role="grid"
      aria-label="두더지 잡기 9개 구멍 게임판"
    >
      <div className="grid grid-cols-3 gap-3 sm:gap-5">
        {HOLE_INDICES.map((index) => {
          const isUp = activeHole === index;
          const isHit = hitHole === index;
          const showMole = isUp || isHit;
          const showBurst = hitEffect !== null && hitEffect.holeIndex === index;

          return (
            <button
              key={index}
              type="button"
              disabled={!isPlaying}
              onPointerDown={(e) => handlePointerDown(e, index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              aria-label={`${index + 1}번 구멍${isUp ? ' (두더지 등장)' : ''}`}
              className={`group relative flex h-24 sm:h-32 w-full flex-col items-center justify-end overflow-visible rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 touch-manipulation ${
                isPlaying ? 'cursor-pointer' : 'cursor-default'
              }`}
            >
              {/* Floating +1 and pixel star impact burst */}
              {showBurst && (
                <div
                  key={hitEffect.key}
                  className="animate-score-pop pointer-events-none absolute -top-2 left-1/2 z-30 flex items-center gap-1"
                >
                  <PixelStarBurst className="h-5 w-5" />
                  <span className="font-arcade-mono text-base sm:text-lg font-bold text-emerald-300 drop-shadow-[0_2px_0_#022c22]">
                    +1
                  </span>
                </div>
              )}

              {/* Clipped pit mask so mole emerges cleanly from inside the hole */}
              <div className="relative z-10 flex h-20 sm:h-26 w-full items-end justify-center overflow-hidden">
                {/* Back shadow rim of the dirt hole */}
                <div
                  className="absolute bottom-2 h-8 sm:h-10 w-[86%] rounded-t-[50%] rounded-b-[45%] border-2 border-[#3b2210] bg-[#1c120c] shadow-[inset_0_6px_0_#0d0805]"
                  aria-hidden="true"
                />

                {/* Mole sprite container */}
                <div
                  className={`relative z-10 flex items-end justify-center transition-transform duration-100 ease-out will-change-transform ${
                    showMole ? 'translate-y-1 opacity-100' : 'translate-y-[108%] opacity-0'
                  }`}
                >
                  <div className={isHit ? 'animate-mole-bonk' : ''}>
                    <PixelMoleSprite
                      hit={isHit}
                      className="h-16 w-16 sm:h-22 sm:w-22 drop-shadow-[0_3px_0_rgba(0,0,0,0.45)]"
                    />
                  </div>
                </div>
              </div>

              {/* Front dirt lip overlapping mole's bottom edge */}
              <div
                className="relative z-20 -mt-3 h-4 sm:h-5 w-[92%] rounded-b-sm border-2 border-[#3b2210] bg-[#7c4d2b] shadow-[0_3px_0_#0b331b,inset_0_2px_0_#9a633a]"
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};
